/**
 * GET /api/health — quick check that the backend is deployed and which settings are present.
 * Shows only true/false, never the values.
 */
import { json } from './_lib/http.js';
import { one, ping, schemaReady } from './_lib/db.js';
import { pushReady } from './_lib/push.js';

const has = (k: string) => Boolean((process.env[k] || '').trim());

export async function GET(): Promise<Response> {
  const dbOk = has('DATABASE_URL') ? await ping() : false;
  const schema = dbOk ? await schemaReady() : false;
  const admins = schema ? Number((await one<{ n: number }>("select count(*)::int as n from team where role = 'admin' and active").catch(() => null))?.n || 0) : 0;
  return json({
    ok: true,
    sliq_env: process.env.SLIQ_ENV || 'uat',
    sliq_api: (() => { try { return process.env.SLIQ_API_BASE || new URL(process.env.SLIQ_TOKEN_URL || '').origin; } catch { return null; } })(),
    configured: {
      database: has('DATABASE_URL'),
      database_reachable: dbOk,
      tables: schema,
      admin_added: admins > 0,
      sliq: ['SLIQ_TOKEN_URL', 'SLIQ_CLIENT_ID', 'SLIQ_CLIENT_SECRET', 'SLIQ_SOURCE_CODE'].every(has),
      email: ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'].every(has),
      team_alerts: has('LEAD_EMAIL_TO'),
      origin_check: has('ALLOWED_ORIGINS'),
      site_url: has('SITE_URL'),
    },
    app: {
      android_links: has('ANDROID_CERT_SHA256'),
      ios_links: has('APPLE_TEAM_ID'),
      push_android: pushReady().android,
      push_ios: pushReady().ios,
      devices_table: schema ? Boolean((await one<{ ok: boolean }>("select to_regclass('public.app_devices') is not null as ok").catch(() => null))?.ok) : false,
    },
  });
}
