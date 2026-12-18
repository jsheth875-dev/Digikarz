/**
 * The small query engine behind /api/db: select / insert / update / upsert / delete with the filters
 * the website uses (eq, neq, gt, gte, lt, lte, like, ilike, is, in), order, limit, range and count.
 * Every table has an "extra" jsonb column: fields without a column of their own are kept there
 * and returned as normal fields.
 */
import type { PoolClient } from 'pg';
import { db } from './db.js';
import { AUDITED, HIDDEN, READONLY, scope, type Op, type Table } from './access.js';
import type { Who } from './session.js';
import { afterChange, beforeInsert, beforeUpdate } from './hooks.js';

type Col = { name: string; type: string };
let colCache: Map<string, Map<string, Col>> | null = null;

export async function columns(table: string): Promise<Map<string, Col>> {
  if (!colCache) {
    const r = await db().query(
      `select table_name, column_name, data_type, udt_name from information_schema.columns where table_schema = 'public'`,
    );
    colCache = new Map();
    for (const row of r.rows) {
      if (!colCache.has(row.table_name)) colCache.set(row.table_name, new Map());
      const type = row.data_type === 'USER-DEFINED' || row.data_type === 'ARRAY' ? row.udt_name : row.data_type;
      colCache.get(row.table_name)!.set(row.column_name, { name: row.column_name, type });
    }
  }
  const m = colCache.get(table);
  if (!m) throw new QueryError(`Table ${table} is missing. Run db/schema.sql in Neon.`, 500);
  return m;
}

export class QueryError extends Error { constructor(msg: string, public status = 400) { super(msg); } }

const IDENT = /^[a-z_][a-z0-9_]*$/;
const pk = (t: string) => (t === 'app_settings' ? 'key' : 'id');
const isJson = (c?: Col) => !!c && (c.type === 'jsonb' || c.type === 'json');
const pgType = (c: Col) => ({ 'timestamp with time zone': 'timestamptz', 'character varying': 'text' } as Record<string, string>)[c.type] || c.type;

export type Filter = [string, string, unknown];
export type QueryReq = {
  table: Table; op: Op | 'upsert';
  columns?: string; filters?: Filter[]; order?: { col: string; asc?: boolean; nullsFirst?: boolean }[];
  limit?: number; offset?: number; count?: boolean; head?: boolean;
  values?: Record<string, unknown> | Record<string, unknown>[]; onConflict?: string;
};

/** Row from the database -> what the browser sees (extra merged in, hidden columns removed). */
export function out(table: Table, row: Record<string, any>): Record<string, any> {
  const { extra, ...rest } = row;
  const r: Record<string, any> = { ...rest };
  // fields kept in "extra" (a column may have been added later: then the column wins if it has a value)
  if (extra && typeof extra === 'object') for (const [k, v] of Object.entries(extra)) if (r[k] === undefined || r[k] === null) r[k] = v;
  for (const h of HIDDEN[table] || []) delete r[h];
  return r;
}

class Params {
  list: unknown[] = [];
  add = (v: unknown) => { this.list.push(v); return `$${this.list.length}`; };
}

async function colExpr(table: string, col: string): Promise<{ sql: string; col?: Col }> {
  if (!IDENT.test(col)) throw new QueryError(`Bad column name: ${col}`);
  const c = (await columns(table)).get(col);
  return c ? { sql: `t.${col}`, col: c } : { sql: `(t.extra->>'${col}')` };
}

async function where(table: Table, filters: Filter[] = [], P: Params): Promise<string[]> {
  const parts: string[] = [];
  for (const [col, op, raw] of filters) {
    const { sql, col: c } = await colExpr(table, col);
    if ((HIDDEN[table] || []).includes(col)) throw new QueryError(`Not allowed: ${col}`, 403);
    const v = !c && raw !== null && typeof raw !== 'object' ? String(raw) : isJson(c) && raw !== null ? JSON.stringify(raw) : raw;
    switch (op) {
      case 'eq': parts.push(`${sql} = ${P.add(v)}`); break;
      case 'neq': parts.push(`${sql} is distinct from ${P.add(v)}`); break;
      case 'gt': parts.push(`${sql} > ${P.add(v)}`); break;
      case 'gte': parts.push(`${sql} >= ${P.add(v)}`); break;
      case 'lt': parts.push(`${sql} < ${P.add(v)}`); break;
      case 'lte': parts.push(`${sql} <= ${P.add(v)}`); break;
      case 'like': parts.push(`${sql}::text like ${P.add(v)}`); break;
      case 'ilike': parts.push(`${sql}::text ilike ${P.add(v)}`); break;
      case 'is':
        if (raw === null) parts.push(`${sql} is null`);
        else if (raw === true) parts.push(`${sql} is true`);
        else if (raw === false) parts.push(`${sql} is false`);
        else throw new QueryError('Bad "is" filter');
        break;
      case 'in': {
        if (!Array.isArray(raw)) throw new QueryError('"in" needs a list');
        if (!raw.length) { parts.push('false'); break; }
        parts.push(`${sql} = any(${P.add(c ? raw : raw.map(String))}${c ? `::${pgType(c)}[]` : '::text[]'})`);
        break;
      }
      default: throw new QueryError(`Filter ${op} is not supported`);
    }
  }
  return parts;
}

function scopeSql(w: Who | null, table: Table, op: Op, P: Params): string {
  const s = scope(w, table, op, P.add);
  if (!s) throw new QueryError(w ? 'You are not allowed to do this.' : 'Please sign in again.', w ? 403 : 401);
  return s === 'all' ? 'true' : s.sql;
}

/** Remove fields the browser may not set (hidden / read-only); server code may set them. */
function allowed(ctx: Ctx, table: Table, row: Record<string, unknown>) {
  const r = { ...row };
  if (!ctx.server) for (const k of [...(HIDDEN[table] || []), ...(READONLY[table] || []), 'extra']) delete r[k];
  return r;
}

/** Split a row into real columns + extra. */
async function encode(table: Table, row: Record<string, unknown>) {
  const cols = await columns(table);
  const set: Record<string, unknown> = {};
  const extra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (v === undefined || k === 'extra') continue;
    if (!IDENT.test(k)) continue;
    const c = cols.get(k);
    if (c) set[k] = isJson(c) && v !== null ? JSON.stringify(v) : v !== null && typeof v === 'object' && !(v instanceof Date) ? JSON.stringify(v) : v;
    else extra[k] = v;
  }
  return { set, extra };
}

export type Ctx = { client: PoolClient; who: Who | null; actor: string; server?: boolean };

/** Insert one row (runs hooks + audit). `server` = trusted server code: no permission check. */
export async function insertRow(ctx: Ctx, table: Table, row: Record<string, unknown>): Promise<Record<string, any>> {
  const r = await beforeInsert(ctx, table, allowed(ctx, table, row));
  const { set, extra } = await encode(table, r);
  if (ctx.server && r.extra && typeof r.extra === 'object') Object.assign(extra, r.extra);
  if (!ctx.server) {
    // check the new row against what this person may write, before writing it
    const Q = new Params();
    const s = scope(ctx.who, table, 'insert', Q.add);
    if (!s) throw new QueryError(ctx.who ? 'You are not allowed to do this.' : 'Please sign in again.', ctx.who ? 403 : 401);
    if (s !== 'all') {
      const meta = await columns(table);
      const probe = Object.keys(set).map((c) => `${Q.add(set[c])}::${pgType(meta.get(c)!)} as ${c}`);
      for (const m of s.sql.matchAll(/\bt\.([a-z_]+)/g)) if (!(m[1] in set) && meta.has(m[1]) && !probe.some((x) => x.endsWith(` as ${m[1]}`))) probe.push(`null::${pgType(meta.get(m[1])!)} as ${m[1]}`);
      const ok = await ctx.client.query(`select 1 from (select ${probe.join(', ') || '1 as x'}) t where ${s.sql}`, Q.list);
      if (!ok.rowCount) throw new QueryError('You are not allowed to do this.', 403);
    }
  }
  const P = new Params();
  const cols = Object.keys(set);
  const vals = cols.map((c) => P.add(set[c]));
  cols.push('extra'); vals.push(`${P.add(JSON.stringify(extra))}::jsonb`);
  const res = await ctx.client.query(`insert into ${table} as t (${cols.join(', ')}) values (${vals.join(', ')}) returning *`, P.list);
  const created = res.rows[0];
  await afterChange(ctx, table, 'insert', null, created);
  if (AUDITED.has(table)) await audit(ctx, table, 'insert', created[pk(table)], strip(table, created));
  return created;
}

/** Update rows matching filters (inside the caller's scope); returns new rows. */
export async function updateRows(ctx: Ctx, table: Table, values: Record<string, unknown>, filters: Filter[]): Promise<Record<string, any>[]> {
  const P = new Params();
  const w = await where(table, filters, P);
  if (!w.length) throw new QueryError('An update needs a filter.');
  if (!ctx.server) w.push(scopeSql(ctx.who, table, 'update', P));
  const old = (await ctx.client.query(`select * from ${table} t where ${w.join(' and ')} for update`, P.list)).rows;
  const cols = await columns(table);
  const done: Record<string, any>[] = [];
  for (const o of old) {
    const v = await beforeUpdate(ctx, table, o, allowed(ctx, table, values));
    const { set, extra } = await encode(table, v);
    const Q = new Params();
    delete set.updated_at; // always set by the server below
    const sets = Object.keys(set).map((c) => `${c} = ${Q.add(set[c])}`);
    if (Object.keys(extra).length) sets.push(`extra = t.extra || ${Q.add(JSON.stringify(extra))}::jsonb`);
    if (!sets.length) { done.push(o); continue; }
    if (cols.has('updated_at')) sets.push('updated_at = now()');
    const r = await ctx.client.query(`update ${table} t set ${sets.join(', ')} where ${pk(table)} = ${Q.add(o[pk(table)])} returning *`, Q.list);
    const n = r.rows[0];
    await afterChange(ctx, table, 'update', o, n);
    if (AUDITED.has(table)) {
      const ch = diff(strip(table, o), strip(table, n));
      if (ch) await audit(ctx, table, 'update', n[pk(table)], ch);
    }
    done.push(n);
  }
  return done;
}

export async function deleteRows(ctx: Ctx, table: Table, filters: Filter[]): Promise<Record<string, any>[]> {
  const P = new Params();
  const w = await where(table, filters, P);
  if (!w.length) throw new QueryError('A delete needs a filter.');
  if (!ctx.server) w.push(scopeSql(ctx.who, table, 'delete', P));
  const rows = (await ctx.client.query(`delete from ${table} t where ${w.join(' and ')} returning *`, P.list)).rows;
  for (const o of rows) {
    await afterChange(ctx, table, 'delete', o, null);
    if (AUDITED.has(table)) await audit(ctx, table, 'delete', o[pk(table)], strip(table, o));
  }
  return rows;
}

const strip = (table: Table, r: Record<string, any>) => {
  const o = out(table, r);
  delete o.updated_at;
  return o;
};
function diff(a: Record<string, any>, b: Record<string, any>) {
  const ch: Record<string, { old: unknown; new: unknown }> = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] instanceof Date ? a[k].toISOString() : a[k];
    const y = b[k] instanceof Date ? b[k].toISOString() : b[k];
    if (JSON.stringify(x ?? null) !== JSON.stringify(y ?? null)) ch[k] = { old: x ?? null, new: y ?? null };
  }
  return Object.keys(ch).length ? ch : null;
}
async function audit(ctx: Ctx, table: string, action: string, rowId: unknown, changes: unknown) {
  await ctx.client.query('insert into audit_log (table_name, row_id, action, actor, changes) values ($1, $2, $3, $4, $5)', [
    table, String(rowId ?? ''), action, ctx.actor, JSON.stringify(changes),
  ]);
}

/** Run one request from /api/db. */
export async function run(who: Who | null, q: QueryReq): Promise<{ data: unknown; count?: number | null }> {
  const table = q.table;
  const actor = who ? who.email : 'website';
  const client = await db().connect();
  try {
    if (q.op === 'select') {
      const P = new Params();
      const w = await where(table, q.filters, P);
      w.push(scopeSql(who, table, 'select', P));
      const order: string[] = [];
      for (const o of q.order || []) {
        const { sql } = await colExpr(table, o.col);
        order.push(`${sql} ${o.asc === false ? 'desc' : 'asc'} ${o.nullsFirst === undefined ? '' : o.nullsFirst ? 'nulls first' : 'nulls last'}`);
      }
      const base = `from ${table} t where ${w.join(' and ')}`;
      let count: number | null = null;
      if (q.count) count = Number((await client.query(`select count(*) as n ${base}`, P.list)).rows[0].n);
      if (q.head) return { data: null, count };
      const limit = Math.min(Math.max(Number(q.limit) || 5000, 1), 10000);
      const offset = Math.max(Number(q.offset) || 0, 0);
      const rows = (await client.query(`select * ${base}${order.length ? ` order by ${order.join(', ')}` : ''} limit ${limit} offset ${offset}`, P.list)).rows;
      let data = rows.map((r) => out(table, r));
      const want = (q.columns || '*').split(',').map((s) => s.trim()).filter(Boolean);
      if (want.length && !want.includes('*')) data = data.map((r) => Object.fromEntries(want.map((k) => [k, r[k] ?? null])));
      return { data, count };
    }
    await client.query('begin');
    const ctx: Ctx = { client, who, actor };
    let rows: Record<string, any>[] = [];
    const list = Array.isArray(q.values) ? q.values : q.values ? [q.values] : [];
    if (q.op === 'insert') {
      for (const v of list) rows.push(await insertRow(ctx, table, v));
    } else if (q.op === 'update') {
      rows = await updateRows(ctx, table, (q.values || {}) as Record<string, unknown>, q.filters || []);
    } else if (q.op === 'delete') {
      rows = await deleteRows(ctx, table, q.filters || []);
    } else if (q.op === 'upsert') {
      const keys = (q.onConflict || pk(table)).split(',').map((s) => s.trim());
      for (const v of list) {
        const f: Filter[] = keys.map((k) => [k, 'eq', v[k]] as Filter);
        const meta = await columns(table);
        if (!keys.every((k) => meta.has(k))) throw new QueryError('Bad onConflict');
        const exists = keys.every((k) => v[k] !== undefined && v[k] !== null)
          ? (await client.query(`select 1 from ${table} where ${keys.map((k, i) => `${k} = $${i + 1}`).join(' and ')}`, keys.map((k) => v[k]))).rowCount
          : 0;
        if (exists) rows.push(...(await updateRows(ctx, table, v, f)));
        else rows.push(await insertRow(ctx, table, v));
      }
    } else throw new QueryError('Unknown operation');
    await client.query('commit');
    return { data: rows.map((r) => out(table, r)) };
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
