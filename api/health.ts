/**
 * GET /api/health — quick check that the backend is deployed and which settings are present.
 * Shows only true/false, never the values.
 */
import { json } from './_lib/http.js';
import { ping } from './_lib/db.js';

const has = (k: string) => Boolean((process.env[k] || '').trim());

export async function GET(): Promise<Response> {
  return json({
    ok: true,
    sliq_env: process.env.SLIQ_ENV || 'uat',
    configured: {
      database: has('DATABASE_URL'),
      database_reachable: has('DATABASE_URL') ? await ping() : false,
      sliq: ['SLIQ_TOKEN_URL', 'SLIQ_CLIENT_ID', 'SLIQ_CLIENT_SECRET', 'SLIQ_SOURCE_CODE'].every(has),
      email: ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'LEAD_EMAIL_TO'].every(has),
      origin_check: has('ALLOWED_ORIGINS'),
    },
  });
}
