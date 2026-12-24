/**
 * What happens automatically when rows change (this replaces the old Supabase database triggers):
 *  - new lead: reference number, consent records, "new lead" notification, team email, customer update
 *  - status change: customer update (WhatsApp queue or email), closed_at, commission when Disbursed
 *  - assignment / documents / tasks: notifications for the right person
 */
import { randomInt } from 'node:crypto';
import type { Ctx } from './query.js';
import type { Table } from './access.js';
import { env } from './http.js';
import { esc, sendMail, smtpReady, teamAlert, wrap } from './notify.js';
import { pushToLead } from './push.js';

type Row = Record<string, any>;
const CLOSED = ['disbursed', 'rejected', 'not_interested'];
const DEFAULT_ALERTS = ['new', 'docs_pending', 'sent_to_bank', 'approved', 'disbursed'];
export const PRODUCT: Record<string, string> = {
  personal: 'Personal Loan', business: 'Business Loan', securities: 'Loan Against Investments', card: 'Credit Card', other: 'General enquiry',
};
const SOURCE: Record<string, string> = {
  apply: 'Full application', quick_form: 'Quick form', card_form: 'Card enquiry', contact: 'Contact page', manual: 'Added by team', partner: 'Partner',
};

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function code(n = 6) { let s = ''; for (let i = 0; i < n; i++) s += ALPHABET[randomInt(ALPHABET.length)]; return s; }

/** Unique reference like DK7K2M9Q (leads), GR... (complaints), DR... (data requests). */
export async function newRef(ctx: Pick<Ctx, 'client'>, prefix: string, table: string, col: string): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const ref = prefix + code();
    const r = await ctx.client.query(`select 1 from ${table} where ${col} = $1`, [ref]);
    if (!r.rowCount) return ref;
  }
  throw new Error('Could not make a reference number');
}

export const siteUrl = (fallback = '') => (env('SITE_URL', false) || fallback || 'https://www.digikarz.com').replace(/\/$/, '');

export async function notify(ctx: Pick<Ctx, 'client'>, n: { user_id?: string | null; kind: string; title: string; body?: string; lead_id?: string | null }) {
  await ctx.client.query('insert into notifications (user_id, kind, title, body, lead_id) values ($1, $2, $3, $4, $5)', [
    n.user_id || null, n.kind, n.title.slice(0, 200), (n.body || '').slice(0, 500), n.lead_id || null,
  ]);
}

async function setting(ctx: Pick<Ctx, 'client'>, key: string): Promise<any> {
  const r = await ctx.client.query('select value from app_settings where key = $1', [key]);
  return r.rows[0]?.value ?? null;
}

/* ---------- customer updates ---------- */

function message(lead: Row, status: string): string {
  const first = String(lead.name || '').trim().split(/\s+/)[0] || 'there';
  const card = lead.product === 'card';
  const what = card ? `credit card request${lead.card_name ? ` (${lead.card_name})` : ''}` : `${PRODUCT[lead.product] || 'loan'} application`;
  const ref = lead.ref;
  const track = `${siteUrl()}/track`;
  const t: Record<string, string> = {
    new: `Hi ${first}, thank you for choosing DigiKarz. We have received your ${what}. Your reference number is ${ref}. Our team will call you soon. Track it any time: ${track}`,
    contacted: `Hi ${first}, our team has spoken to you about your ${what} (ref ${ref}). Reply here if you have any questions.`,
    docs_pending: `Hi ${first}, we need a few documents to move your ${what} (ref ${ref}) forward. Our team will share a secure upload link. DigiKarz never asks for OTPs or passwords.`,
    sent_to_bank: `Hi ${first}, your ${what} (ref ${ref}) has been sent to the ${card ? 'bank' : 'lender'} for review. We will update you as soon as we hear back.`,
    approved: card ? `Good news, ${first}! The bank has approved your credit card request (ref ${ref}).` : `Good news, ${first}! The lender has sanctioned your ${what} (ref ${ref}). Please read the Key Fact Statement before you accept.`,
    disbursed: card ? `Hi ${first}, your credit card has been issued (ref ${ref}). Thank you for choosing DigiKarz.` : `Hi ${first}, the lender has sent the money for your ${what} (ref ${ref}). Thank you for choosing DigiKarz.`,
    rejected: `Hi ${first}, we are sorry: the ${card ? 'bank' : 'lender'} could not approve your ${what} (ref ${ref}) this time. Our team can tell you about other options.`,
    not_interested: `Hi ${first}, we have closed your ${what} (ref ${ref}) as you asked. You can apply again any time on digikarz.com.`,
  };
  return t[status] || `Hi ${first}, there is an update on your ${what} (ref ${ref}). Track it at ${track}`;
}

/** Queue (or email) a status update to the customer, if they agreed to updates and this status is switched on. */
/** Short lock-screen text for the mobile app (no names or amounts). */
function pushText(lead: Row, status: string): { title: string; body: string } {
  const card = lead.product === 'card';
  const t: Record<string, string> = {
    new: 'We have received your application. Our team will call you soon.',
    contacted: 'Our team has been in touch about your application.',
    docs_pending: 'We need a few documents to move your application forward.',
    sent_to_bank: `Your application has been sent to the ${card ? 'bank' : 'lender'} for review.`,
    approved: card ? 'Good news! Your credit card request has been approved.' : 'Good news! Your loan has been sanctioned. Please read the Key Fact Statement before you accept.',
    disbursed: card ? 'Your credit card has been issued.' : 'The lender has sent the money for your loan.',
    rejected: `The ${card ? 'bank' : 'lender'} could not approve your application this time. Our team can tell you about other options.`,
    not_interested: 'Your application has been closed as you asked.',
  };
  return { title: `Application ${lead.ref}`, body: t[status] || 'There is an update on your application.' };
}

export async function customerUpdate(ctx: Pick<Ctx, 'client' | 'actor'>, lead: Row, status: string) {
  if (lead.erased_at) return;
  const alerts = (await setting(ctx, 'customer_alerts'))?.statuses || DEFAULT_ALERTS;
  if (!alerts.includes(status)) return;
  // mobile app: the customer switched notifications on in the app for this application, so that is their consent.
  // 'new' is skipped: they are looking at the confirmation screen at that moment.
  if (status !== 'new') {
    await pushToLead(ctx.client, lead.id, { ...pushText(lead, status), url: `${siteUrl()}/track` }).catch((e) => console.error('push', e));
  }
  if (!lead.consent_comms) return;
  const body = message(lead, status);
  // an older update that was never sent is no longer useful
  await ctx.client.query(`update outbound_messages set status = 'skipped' where lead_id = $1 and status = 'pending'`, [lead.id]);
  const from = await setting(ctx, 'email_from');
  let state = 'pending', channel: string | null = null, sentAt: Date | null = null, error: string | null = null;
  if (typeof from === 'string' && from && lead.email && smtpReady()) {
    const ok = await sendMail(lead.email, `Update on your application ${lead.ref}: DigiKarz`,
      wrap(`<p>${esc(body)}</p><p style="font-size:12px;color:#777">You get these updates because you asked for them on digikarz.com. Reply STOP to this email to stop them.</p>`), { from });
    if (ok) { state = 'sent'; channel = 'email'; sentAt = new Date(); } else error = 'Email could not be sent; send on WhatsApp instead.';
  }
  await ctx.client.query(
    `insert into outbound_messages (lead_id, event, to_mobile, to_email, body, status, channel, sent_at, sent_by, error) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [lead.id, status, lead.mobile || null, lead.email || null, body, state, channel, sentAt, state === 'sent' ? 'Automatic email' : null, error],
  );
}

/* ---------- commissions ---------- */

export async function syncCommission(ctx: Pick<Ctx, 'client'>, lead: Row) {
  if (lead.status !== 'disbursed' || !lead.lender || !(Number(lead.disbursed_amount) > 0)) return;
  const amount = Number(lead.disbursed_amount);
  const lender = (await ctx.client.query('select id from lenders where lower(name) = lower($1)', [lead.lender])).rows[0];
  const rule = lender
    ? (await ctx.client.query('select rate_pct, flat_amount from payout_rules where lender_id = $1 and product = $2', [lender.id, lead.product])).rows[0]
    : null;
  const rate = Number(rule?.rate_pct) || 0, flat = Number(rule?.flat_amount) || 0;
  const partner = lead.partner_id ? (await ctx.client.query('select payout_pct from partners where id = $1', [lead.partner_id])).rows[0] : null;
  const partnerAmount = partner ? Math.round((amount * (Number(partner.payout_pct) || 0)) / 100) : null;
  await ctx.client.query(
    `insert into commissions (lead_id, partner_id, lender, lender_id, product, disbursed_amount, disbursed_on, rate_pct, flat_amount, commission_amount, lender_status, partner_amount, partner_status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'expected',$11,$12)
     on conflict (lead_id) do update set partner_id = excluded.partner_id, lender = excluded.lender, lender_id = excluded.lender_id, product = excluded.product,
       disbursed_amount = excluded.disbursed_amount, disbursed_on = excluded.disbursed_on, rate_pct = excluded.rate_pct, flat_amount = excluded.flat_amount,
       commission_amount = excluded.commission_amount, partner_amount = excluded.partner_amount,
       partner_status = case when commissions.partner_status in ('none') or excluded.partner_status = 'none' then excluded.partner_status else commissions.partner_status end,
       updated_at = now()`,
    [lead.id, lead.partner_id || null, lead.lender, lender?.id || null, lead.product, amount, lead.disbursed_on || new Date().toISOString().slice(0, 10),
      rate, flat, Math.round((amount * rate) / 100 + flat), partnerAmount, partner ? 'pending' : 'none'],
  );
}

/* ---------- consent records ---------- */

export async function recordConsent(ctx: Pick<Ctx, 'client'>, c: { lead_id: string | null; mobile: string; purpose: string; granted: boolean; notice: string; source: string; recorded_by: string; ip?: string }) {
  await ctx.client.query('insert into consents (lead_id, mobile, purpose, granted, notice, source, recorded_by, ip) values ($1,$2,$3,$4,$5,$6,$7,$8)',
    [c.lead_id, c.mobile, c.purpose, c.granted, c.notice, c.source, c.recorded_by, c.ip || null]);
}

/* ---------- hooks called by the query engine ---------- */

export async function beforeInsert(ctx: Ctx, table: Table, row: Row): Promise<Row> {
  if (table === 'leads') {
    row.ref = await newRef(ctx, 'DK', 'leads', 'ref');
    row.status = row.status || 'new';
    row.product = PRODUCT[row.product] ? row.product : 'other';
    if (!ctx.server) row.source = row.source || 'manual';
    if (CLOSED.includes(row.status)) row.closed_at = new Date();
  }
  if (table === 'tasks' && ctx.who && !ctx.server) row.created_by = row.created_by || ctx.who.id;
  if (table === 'lead_documents' && ctx.who?.role === 'partner') { row.uploaded_via = 'partner'; row.status = 'uploaded'; }
  if (table === 'team' && typeof row.email === 'string') row.email = row.email.trim().toLowerCase();
  return row;
}

export async function beforeUpdate(_ctx: Ctx, table: Table, old: Row, v: Row): Promise<Row> {
  if (table === 'leads' && typeof v.status === 'string' && v.status !== old.status) {
    if (CLOSED.includes(v.status)) { if (!CLOSED.includes(old.status) || !old.closed_at) v.closed_at = new Date(); }
    else v.closed_at = null;
  }
  if (table === 'team' && typeof v.email === 'string') v.email = v.email.trim().toLowerCase();
  return v;
}

export async function afterChange(ctx: Ctx, table: Table, action: 'insert' | 'update' | 'delete', old: Row | null, row: Row | null) {
  if (table === 'leads' && action === 'insert' && row) {
    const who = row.source === 'partner' ? 'partner' : row.source === 'manual' ? 'team' : 'website';
    const notice = who === 'website' ? `Website form (${SOURCE[row.source] || row.source || 'website'})` : who === 'partner' ? 'Confirmed by partner' : 'Recorded by team';
    if (row.mobile) {
      await recordConsent(ctx, { lead_id: row.id, mobile: row.mobile, purpose: 'contact', granted: true, notice, source: who, recorded_by: ctx.actor, ip: row.ip });
      await recordConsent(ctx, { lead_id: row.id, mobile: row.mobile, purpose: 'updates', granted: !!row.consent_comms, notice, source: who, recorded_by: ctx.actor, ip: row.ip });
      if (row.source === 'apply' || row.source === 'partner')
        await recordConsent(ctx, { lead_id: row.id, mobile: row.mobile, purpose: 'data_sharing', granted: true, notice, source: who, recorded_by: ctx.actor, ip: row.ip });
    }
    await notify(ctx, { kind: 'new_lead', title: `New lead: ${row.name || row.mobile || row.ref}`, body: `${PRODUCT[row.product] || ''} · ${SOURCE[row.source] || row.source || ''} · ${row.ref}`, lead_id: row.id });
    if (row.assigned_to) await notify(ctx, { user_id: row.assigned_to, kind: 'assigned', title: `Lead assigned to you: ${row.name || row.ref}`, body: `${PRODUCT[row.product] || ''} · ${row.ref}`, lead_id: row.id });
    await customerUpdate(ctx, row, row.status);
    if (row.source !== 'manual') {
      await teamAlert(`New lead: ${PRODUCT[row.product] || ''}: ${row.name || row.mobile}`, [
        ['Reference', row.ref], ['Product', PRODUCT[row.product]], ['Card', row.card_name], ['Name', row.name], ['Mobile', row.mobile],
        ['Mobile verified by OTP', row.mobile_verified ? 'Yes' : 'No'], ['Email', row.email], ['City', row.city], ['PIN code', row.pincode],
        ['Amount', row.amount ? `₹${Number(row.amount).toLocaleString('en-IN')}` : ''], ['Purpose', row.purpose], ['Message', row.message],
        ['Came from', SOURCE[row.source] || row.source], ['Admin', `${siteUrl()}/admin`],
      ], row.email || undefined);
    }
  }
  if (table === 'leads' && action === 'update' && old && row) {
    if (row.status !== old.status) await customerUpdate(ctx, row, row.status);
    if (row.status === 'disbursed' && (row.status !== old.status || row.lender !== old.lender || Number(row.disbursed_amount) !== Number(old.disbursed_amount)
      || String(row.disbursed_on) !== String(old.disbursed_on) || row.partner_id !== old.partner_id)) await syncCommission(ctx, row);
    if (row.assigned_to && row.assigned_to !== old.assigned_to && row.assigned_to !== ctx.who?.id)
      await notify(ctx, { user_id: row.assigned_to, kind: 'assigned', title: `Lead assigned to you: ${row.name || row.ref}`, body: `${PRODUCT[row.product] || ''} · ${row.ref}`, lead_id: row.id });
    if (!!row.consent_comms !== !!old.consent_comms && row.mobile) {
      await recordConsent(ctx, { lead_id: row.id, mobile: row.mobile, purpose: 'updates', granted: !!row.consent_comms, notice: row.consent_comms ? 'Customer agreed (told the team)' : 'Customer asked to stop updates', source: 'team', recorded_by: ctx.actor });
      if (!row.consent_comms) await ctx.client.query(`update outbound_messages set status = 'skipped' where lead_id = $1 and status = 'pending'`, [row.id]);
    }
  }
  if (table === 'lead_documents' && action === 'insert' && row && row.uploaded_via !== 'team') {
    const lead = (await ctx.client.query('select name, ref, assigned_to from leads where id = $1', [row.lead_id])).rows[0];
    if (lead) await notify(ctx, { user_id: lead.assigned_to || null, kind: 'document', title: `New document: ${lead.name || lead.ref}`, body: `${row.doc_type} · from ${row.uploaded_via}`, lead_id: row.lead_id });
  }
  if (table === 'tasks' && row && (action === 'insert' || (action === 'update' && old && row.assigned_to !== old.assigned_to))) {
    if (row.assigned_to && row.assigned_to !== ctx.who?.id)
      await notify(ctx, { user_id: row.assigned_to, kind: 'task', title: `New task: ${row.title}`, body: row.due_at ? `Due ${new Date(row.due_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}` : '', lead_id: row.lead_id });
  }
}
