/**
 * POST /api/db  — the admin portal's table reads and writes (replaces the Supabase REST API).
 * Body: { table, op: select|insert|update|upsert|delete, filters, order, limit, offset, count, head, columns, values, onConflict }
 * Permissions: api/_lib/access.ts. Every change to leads, team, partners, payouts, lenders and products is audited.
 */
import { fail, json, originAllowed, readJson } from './_lib/http.js';
import { currentMember } from './_lib/session.js';
import { QueryError, run, type QueryReq } from './_lib/query.js';
import { TABLES } from './_lib/access.js';

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const b = (await readJson(req, 1_000_000)) as QueryReq | null;
  if (!b || !TABLES.includes(b.table as any)) return fail(400, 'Invalid request.');
  try {
    const who = await currentMember(req);
    const r = await run(who, b);
    return json({ ok: true, ...r });
  } catch (e) {
    if (e instanceof QueryError) return fail(e.status, e.message);
    const msg = String((e as any)?.message || e);
    if ((e as any)?.code === '23505') return fail(409, `duplicate key value violates unique constraint: ${msg}`);
    if ((e as any)?.code === '22P02' || (e as any)?.code === '23502' || (e as any)?.code === '23503') return fail(400, msg);
    console.error('db error', b.table, b.op, e);
    return fail(500, 'Something went wrong. Please try again.');
  }
}
