/**
 * Lead storage in Neon (serverless Postgres) using the standard `pg` driver.
 * DATABASE_URL = Neon's POOLED connection string (host contains "-pooler"), e.g.
 *   postgresql://user:pass@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/digikarz?sslmode=require
 * Server only. Table definition: db/schema.sql
 */
import pg from 'pg';
import { env } from './http.js';

export type Lead = {
  product: 'personal' | 'business' | 'securities' | 'insurance' | 'cards' | 'contact';
  name?: string;
  mobile?: string;
  email?: string;
  pincode?: string;
  amount?: number | null;
  business_name?: string;
  pledge_type?: string;
  topic?: string;
  message?: string;
  consent_contact: boolean;
  consent_share: boolean;
  status?: string;
  partner?: string;
  partner_req_id?: string;
  partner_error?: string;
  mobile_verified?: boolean;
  utm?: Record<string, string> | null;
  page?: string;
  ip?: string;
  user_agent?: string;
};

// Columns we allow to be written. Keys are fixed here, so they are safe to put in SQL text.
const COLUMNS = [
  'product', 'name', 'mobile', 'email', 'pincode', 'amount', 'business_name', 'pledge_type', 'topic', 'message',
  'consent_contact', 'consent_share', 'status', 'partner', 'partner_req_id', 'partner_error', 'mobile_verified', 'utm', 'page', 'ip', 'user_agent',
] as const;

// One small pool per function instance; Neon's pooler (PgBouncer) handles many instances.
let pool: pg.Pool | null = null;
function db(): pg.Pool {
  if (!pool) {
    const url = env('DATABASE_URL');
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    pool = new pg.Pool({
      connectionString: url,
      ssl: local ? undefined : { rejectUnauthorized: true },
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    });
    pool.on('error', (e) => console.error('pg pool error', e));
  }
  return pool;
}

const pick = (obj: Partial<Lead>) =>
  COLUMNS.filter((c) => obj[c] !== undefined).map((c) => [c, c === 'utm' && obj.utm ? JSON.stringify(obj.utm) : obj[c]] as const);

export async function insertLead(lead: Lead): Promise<string> {
  const cols = pick(lead);
  const sql = `insert into leads (${cols.map(([c]) => c).join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')}) returning id`;
  const r = await db().query<{ id: string }>(sql, cols.map(([, v]) => v));
  return r.rows[0].id;
}

export async function updateLead(id: string, patch: Partial<Lead>): Promise<void> {
  const cols = pick(patch);
  if (!cols.length) return;
  const sets = cols.map(([c], i) => `${c} = $${i + 2}`).join(', ');
  await db().query(`update leads set ${sets}, updated_at = now() where id = $1`, [id, ...cols.map(([, v]) => v)]);
}

/** How many leads matched a column value in the last `minutes` minutes (for rate limiting). */
export async function recentCount(column: 'mobile' | 'ip', value: string, minutes: number): Promise<number> {
  if (!value) return 0;
  const r = await db().query<{ n: number }>(
    `select count(*)::int as n from leads where ${column} = $1 and created_at > now() - make_interval(mins => $2)`,
    [value, minutes],
  );
  return r.rows[0].n;
}

/** OTP send / verify log, used only for rate limiting (table otp_events). */
export async function logOtp(event: 'send' | 'verify_fail', mobile: string, ip: string): Promise<void> {
  await db().query('insert into otp_events (event, mobile, ip) values ($1, $2, $3)', [event, mobile, ip]);
}
export async function recentOtp(event: 'send' | 'verify_fail', column: 'mobile' | 'ip', value: string, minutes: number): Promise<number> {
  if (!value) return 0;
  const r = await db().query<{ n: number }>(
    `select count(*)::int as n from otp_events where event = $1 and ${column} = $2 and created_at > now() - make_interval(mins => $3)`,
    [event, value, minutes],
  );
  return r.rows[0].n;
}

/** Used by /api/health to confirm the database is reachable. */
export async function ping(): Promise<boolean> {
  try { await db().query('select 1'); return true; } catch { return false; }
}

/** Used by /api/health: true once db/schema.sql (with the OTP additions) has been run. */
export async function otpTableReady(): Promise<boolean> {
  try { const r = await db().query("select to_regclass('public.otp_events') is not null as ok"); return !!r.rows[0]?.ok; } catch { return false; }
}
