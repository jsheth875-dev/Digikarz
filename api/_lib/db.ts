/**
 * Neon (Postgres) connection, shared by every /api function. Server only.
 * DATABASE_URL = Neon's POOLED connection string (host contains "-pooler").
 * Tables: db/schema.sql
 */
import pg from 'pg';
import { env } from './http.js';

// Return numbers as numbers and dates as 'YYYY-MM-DD' text (like Supabase did).
pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v))); // numeric
pg.types.setTypeParser(20, (v) => (v === null ? null : Number(v))); // bigint
pg.types.setTypeParser(1082, (v) => v); // date

let pool: pg.Pool | null = null;
export function db(): pg.Pool {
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

export async function q<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  const r = await db().query(sql, params as any[]);
  return r.rows as T[];
}
export async function one<T = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(sql, params))[0] ?? null;
}

/** OTP send / verify log, used only for rate limiting (table otp_events). */
export async function logOtp(event: string, mobile: string, ip: string): Promise<void> {
  await q('insert into otp_events (event, mobile, ip) values ($1, $2, $3)', [event, mobile, ip]);
}
export async function recentOtp(event: string, column: 'mobile' | 'ip', value: string, minutes: number): Promise<number> {
  if (!value) return 0;
  const r = await one<{ n: number }>(
    `select count(*)::int as n from otp_events where event = $1 and ${column} = $2 and created_at > now() - make_interval(mins => $3)`,
    [event, value, minutes],
  );
  return r?.n ?? 0;
}
/** Leads from one mobile / IP in the last N minutes (spam limit on public forms). */
export async function recentLeads(column: 'mobile' | 'ip', value: string, minutes: number): Promise<number> {
  if (!value) return 0;
  const r = await one<{ n: number }>(
    `select count(*)::int as n from leads where ${column} = $1 and created_at > now() - make_interval(mins => $2)`,
    [value, minutes],
  );
  return r?.n ?? 0;
}

export async function ping(): Promise<boolean> {
  try { await q('select 1'); return true; } catch { return false; }
}
/** True once db/schema.sql (December 19 version) has been run. */
export async function schemaReady(): Promise<boolean> {
  try {
    const r = await one<{ ok: boolean }>("select to_regclass('public.audit_log') is not null and to_regclass('public.stored_file_parts') is not null as ok");
    return !!r?.ok;
  } catch { return false; }
}
