/**
 * Who may read or change which table (replaces Supabase row-level security).
 *  Admin: everything. Manager: everything except team logins, deleting leads, payout rates, audit log.
 *  Agent: only leads assigned to them (and their documents, tasks, messages).
 *  Partner: nothing directly; the partner portal uses /api/rpc (own leads only) and may upload documents to own leads.
 *  Not signed in: product settings only (the website reads them). Public forms use /api/rpc.
 */
import type { Who } from './session.js';

export type Op = 'select' | 'insert' | 'update' | 'delete';
/** A scope is extra SQL that limits the rows; P() adds a parameter and returns its $n. */
export type Scope = { sql: string } | 'all' | null;
type P = (v: unknown) => string;

const staff = (w: Who | null) => !!w && w.via === 'session' && ['admin', 'manager', 'agent'].includes(w.role);
const full = (w: Who | null) => !!w && w.via === 'session' && (w.role === 'admin' || w.role === 'manager');
const admin = (w: Who | null) => !!w && w.via === 'session' && w.role === 'admin';

const myLeads = (w: Who, p: P) => `select id from leads where assigned_to = ${p(w.id)}`;

export const TABLES = [
  'leads', 'lead_activity', 'lead_documents', 'upload_links', 'tasks', 'team', 'product_settings', 'app_settings',
  'notifications', 'outbound_messages', 'lenders', 'payout_rules', 'commissions', 'partners', 'grievances',
  'data_requests', 'consents', 'audit_log',
] as const;
export type Table = (typeof TABLES)[number];

/** Tables whose every change is written to audit_log. */
export const AUDITED = new Set<Table>(['leads', 'team', 'partners', 'payout_rules', 'lenders', 'product_settings']);

/** Columns never sent to the browser and never written from it. */
export const HIDDEN: Partial<Record<Table, string[]>> = {
  team: ['password_hash', 'reset_hash', 'reset_expires'],
  leads: ['ip', 'user_agent'],
};

/** Columns the browser may not set directly (the server sets them). */
export const READONLY: Partial<Record<Table, string[]>> = {
  leads: ['ref', 'created_at', 'mobile_verified', 'sliq_req_id', 'erased_at', 'ip', 'user_agent'],
  audit_log: ['id', 'at'],
};

export function scope(w: Who | null, t: Table, op: Op, p: P): Scope {
  const isFull = full(w), isStaff = staff(w);
  switch (t) {
    case 'product_settings':
      return op === 'select' ? 'all' : isFull ? 'all' : null;
    case 'leads':
      if (op === 'delete') return admin(w) ? 'all' : null;
      if (isFull) return 'all';
      if (isStaff) return op === 'insert' ? 'all' : { sql: `t.assigned_to = ${p(w!.id)}` };
      return null;
    case 'lead_activity':
      if (op === 'update' || op === 'delete') return admin(w) ? 'all' : null;
      if (isFull) return 'all';
      if (isStaff) return { sql: `t.lead_id in (${myLeads(w!, p)})` };
      return null;
    case 'lead_documents':
      if (isFull) return 'all';
      if (isStaff) return { sql: `t.lead_id in (${myLeads(w!, p)})` };
      if (w?.role === 'partner' && w.via === 'session' && w.partner_id && op === 'insert')
        return { sql: `t.lead_id in (select id from leads where partner_id = ${p(w.partner_id)})` };
      return null;
    case 'upload_links':
    case 'outbound_messages':
      if (op === 'insert' || op === 'delete') return admin(w) ? 'all' : null;
      if (isFull) return 'all';
      if (isStaff) return { sql: `t.lead_id in (${myLeads(w!, p)})` };
      return null;
    case 'tasks':
      if (isFull) return 'all';
      if (isStaff) {
        if (op === 'insert') return 'all';
        const me = p(w!.id);
        return { sql: op === 'delete' ? `t.created_by = ${me}` : `(t.assigned_to = ${me} or t.created_by = ${me})` };
      }
      return null;
    case 'team':
      if (op === 'select') {
        if (isStaff) return 'all';
        if (w) return { sql: `t.id = ${p(w.id)}` }; // partners (and reset links) read their own row
        return null;
      }
      if (admin(w)) return 'all';
      // managers may add / edit partner logins only
      if (isFull && op !== 'delete') return { sql: `t.role = 'partner'` };
      return null;
    case 'app_settings':
      if (op === 'select') return isStaff ? 'all' : null;
      return isFull ? 'all' : null;
    case 'notifications':
      if (op === 'insert') return null;
      if (op === 'delete') return admin(w) ? 'all' : null;
      if (isFull) return { sql: `(t.user_id is null or t.user_id = ${p(w!.id)})` };
      if (isStaff) return { sql: `t.user_id = ${p(w!.id)}` };
      return null;
    case 'lenders':
    case 'payout_rules':
      if (op === 'select') return isFull ? 'all' : isStaff && t === 'lenders' ? 'all' : null;
      return admin(w) ? 'all' : null;
    case 'commissions':
      if (op === 'insert' || op === 'delete') return admin(w) ? 'all' : null;
      return isFull ? 'all' : null;
    case 'partners':
      if (op === 'delete') return admin(w) ? 'all' : null;
      if (op === 'select') return isFull ? 'all' : isStaff ? 'all' : null;
      return isFull ? 'all' : null;
    case 'grievances':
    case 'data_requests':
    case 'consents':
      if (op === 'insert') return isFull && t === 'consents' ? 'all' : null;
      if (op === 'delete') return admin(w) ? 'all' : null;
      return isFull ? 'all' : null;
    case 'audit_log':
      return op === 'select' && admin(w) ? 'all' : null;
  }
  return null;
}
