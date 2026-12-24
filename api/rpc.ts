/**
 * POST /api/rpc  { fn, args }  — the website's public forms and the partner portal (replaces Supabase RPCs).
 * Public: submit_lead, track_lead, submit_grievance, track_grievance, submit_data_request, upload_link_info,
 *         register_device, unregister_device (mobile app notifications)
 * Team:   create_upload_link, revoke_upload_links, erase_lead_personal_data
 * Partner portal: partner_me, partner_leads, partner_earnings, partner_submit_lead, partner_lead_docs
 */
import { randomBytes } from 'node:crypto';
import { clientIp, cleanUtm, fail, isEmail, isMobile, isPincode, json, originAllowed, readJson, str } from './_lib/http.js';
import { db, recentLeads, recentOtp, logOtp } from './_lib/db.js';
import { currentMember, type Who } from './_lib/session.js';
import { insertRow, out, type Ctx } from './_lib/query.js';
import { newRef, notify } from './_lib/hooks.js';
import { teamAlert } from './_lib/notify.js';
import { otpProofValid } from './_lib/otp.js';

class RpcError extends Error { constructor(msg: string, public status = 400) { super(msg); } }
const need = (ok: unknown, msg: string, status = 400) => { if (!ok) throw new RpcError(msg, status); };
const num = (v: unknown) => { const n = Number(String(v ?? '').replace(/[^\d.]/g, '')); return Number.isFinite(n) && n > 0 ? n : null; };
const PRODUCTS = ['personal', 'business', 'securities', 'card', 'other'];
const isStaff = (w: Who | null) => !!w && w.via === 'session' && ['admin', 'manager', 'agent'].includes(w.role);

/** Lead fields a public form may send. */
function leadFields(p: Record<string, unknown>) {
  return {
    product: PRODUCTS.includes(String(p.product)) ? String(p.product) : 'other',
    name: str(p.name, 100), mobile: str(p.mobile, 10),
    email: str(p.email, 200).toLowerCase() || null, city: str(p.city, 80) || null,
    pincode: str(p.pincode, 6) || null, emp_type: str(p.emp_type, 40) || null, employer: str(p.employer, 120) || null,
    business_name: str(p.business_name, 120) || null, income: num(p.income), amount: num(p.amount),
    purpose: str(p.purpose, 200) || null, message: str(p.message, 2000) || null,
    card_id: str(p.card_id, 80) || null, card_name: str(p.card_name, 120) || null,
    consent_comms: p.consent_comms === true,
  };
}
function checkLead(l: ReturnType<typeof leadFields>) {
  need(l.name.length >= 2, 'Enter your full name.');
  need(isMobile(l.mobile), 'Enter a valid 10-digit mobile number.');
  need(!l.email || isEmail(l.email), 'Enter a valid email address.');
  need(!l.pincode || isPincode(l.pincode), 'Enter a 6-digit PIN code.');
}

async function tx<T>(who: Who | null, actor: string, f: (ctx: Ctx) => Promise<T>): Promise<T> {
  const client = await db().connect();
  try {
    await client.query('begin');
    const r = await f({ client, who, actor, server: true });
    await client.query('commit');
    return r;
  } catch (e) {
    await client.query('rollback').catch(() => {});
    throw e;
  } finally { client.release(); }
}

async function leadForStaff(ctx: Ctx, who: Who, id: string) {
  need(/^[0-9a-f-]{36}$/i.test(id), 'Invalid lead.');
  const r = (await ctx.client.query('select * from leads where id = $1', [id])).rows[0];
  need(r, 'Lead not found.', 404);
  need(who.role !== 'agent' || r.assigned_to === who.id, 'You are not allowed to do this.', 403);
  return r;
}

async function partnerOf(who: Who | null) {
  need(who && who.via === 'session' && who.role === 'partner' && who.partner_id, 'Please sign in again.', 401);
  const client = await db().connect();
  try { return { client, p: (await client.query('select * from partners where id = $1', [who!.partner_id])).rows[0] }; }
  catch (e) { client.release(); throw e; }
}

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const b = await readJson(req, 50_000);
  if (!b || typeof b.fn !== 'string') return fail(400, 'Invalid request.');
  const a = (b.args && typeof b.args === 'object' ? b.args : {}) as Record<string, any>;
  const ip = clientIp(req);
  try {
    const who = await currentMember(req);
    const data = await call(b.fn, a, who, ip, req);
    return json({ ok: true, data });
  } catch (e) {
    if (e instanceof RpcError) return fail(e.status, e.message);
    console.error('rpc error', b.fn, e);
    return fail(500, 'Something went wrong. Please try again.');
  }
}

async function call(fn: string, a: Record<string, any>, who: Who | null, ip: string, req: Request): Promise<unknown> {
  switch (fn) {
    /* ----- public website ----- */
    case 'submit_lead': {
      const p = (a.p || {}) as Record<string, unknown>;
      const l = leadFields(p);
      checkLead(l);
      const source = ['apply', 'quick_form', 'card_form', 'contact'].includes(String(p.source)) ? String(p.source) : 'quick_form';
      if ((await recentLeads('mobile', l.mobile, 10)) >= 5 || (await recentLeads('ip', ip, 10)) >= 20)
        throw new RpcError('Too many requests. Please try again in a few minutes.', 429);
      const row = await tx(null, 'website', (ctx) => insertRow(ctx, 'leads', {
        ...l, source, mobile_verified: otpProofValid(p.otp_proof, l.mobile),
        utm: cleanUtm(p.utm), page: str(p.page, 200) || null, ip, user_agent: str(req.headers.get('user-agent'), 300),
      }));
      return row.ref;
    }
    case 'track_lead': {
      const ref = str(a.p_ref, 20).toUpperCase(), mobile = str(a.p_mobile, 10);
      if (!ref || !isMobile(mobile)) return [];
      if ((await recentOtp('track', 'ip', ip, 10)) >= 30) throw new RpcError('Too many tries. Please wait a few minutes.', 429);
      await logOtp('track', mobile, ip);
      const r = await db().query('select ref, status, product, card_name, created_at, updated_at from leads where ref = $1 and mobile = $2 and erased_at is null', [ref, mobile]);
      return r.rows;
    }
    case 'submit_grievance': {
      const p = (a.p || {}) as Record<string, unknown>;
      const g = {
        name: str(p.name, 100), mobile: str(p.mobile, 10), email: str(p.email, 200).toLowerCase() || null,
        category: str(p.category, 40) || 'other', lead_ref: str(p.lead_ref, 20).toUpperCase() || null, details: str(p.details, 4000),
      };
      need(g.name.length >= 2, 'Enter your name.');
      need(isMobile(g.mobile), 'Enter a valid 10-digit mobile number.');
      need(!g.email || isEmail(g.email), 'Enter a valid email address.');
      need(g.details.length >= 10, 'Please tell us what happened.');
      if ((await recentOtp('grievance', 'ip', ip, 60)) >= 10) throw new RpcError('Too many requests. Please try again later.', 429);
      await logOtp('grievance', g.mobile, ip);
      return tx(null, 'website', async (ctx) => {
        const ticket = await newRef(ctx, 'GR', 'grievances', 'ticket');
        await ctx.client.query(`insert into grievances (ticket, name, mobile, email, category, lead_ref, details, due_at) values ($1,$2,$3,$4,$5,$6,$7, now() + interval '30 days')`,
          [ticket, g.name, g.mobile, g.email, g.category, g.lead_ref, g.details]);
        await notify(ctx, { kind: 'system', title: `New complaint ${ticket}: ${g.name}`, body: g.details.slice(0, 200) });
        await teamAlert(`New complaint ${ticket}`, [['Ticket', ticket], ['Name', g.name], ['Mobile', g.mobile], ['Email', g.email], ['About', g.category], ['Application', g.lead_ref], ['Details', g.details]], g.email || undefined);
        return ticket;
      });
    }
    case 'track_grievance': {
      const t = str(a.p_ticket, 20).toUpperCase(), mobile = str(a.p_mobile, 10);
      if (!t || !isMobile(mobile)) return [];
      if ((await recentOtp('track', 'ip', ip, 10)) >= 30) throw new RpcError('Too many tries. Please wait a few minutes.', 429);
      await logOtp('track', mobile, ip);
      return (await db().query('select ticket, status, created_at, due_at, resolution from grievances where ticket = $1 and mobile = $2', [t, mobile])).rows;
    }
    case 'submit_data_request': {
      const p = (a.p || {}) as Record<string, unknown>;
      const d = {
        name: str(p.name, 100), mobile: str(p.mobile, 10), email: str(p.email, 200).toLowerCase() || null,
        kind: ['access', 'correction', 'deletion', 'withdraw_consent'].includes(String(p.kind)) ? String(p.kind) : 'access', details: str(p.details, 4000) || null,
      };
      need(d.name.length >= 2, 'Enter your name.');
      need(isMobile(d.mobile), 'Enter a valid 10-digit mobile number.');
      need(!d.email || isEmail(d.email), 'Enter a valid email address.');
      if ((await recentOtp('data_request', 'ip', ip, 60)) >= 10) throw new RpcError('Too many requests. Please try again later.', 429);
      await logOtp('data_request', d.mobile, ip);
      return tx(null, 'website', async (ctx) => {
        const ticket = await newRef(ctx, 'DR', 'data_requests', 'ticket');
        await ctx.client.query('insert into data_requests (ticket, name, mobile, email, kind, details) values ($1,$2,$3,$4,$5,$6)', [ticket, d.name, d.mobile, d.email, d.kind, d.details]);
        await notify(ctx, { kind: 'system', title: `New data request ${ticket}: ${d.name}`, body: d.kind });
        await teamAlert(`New data request ${ticket}`, [['Ticket', ticket], ['Name', d.name], ['Mobile', d.mobile], ['Email', d.email], ['Request', d.kind], ['Details', d.details]], d.email || undefined);
        return ticket;
      });
    }
    /* ----- mobile app: notifications for the customer's applications ----- */
    case 'register_device': {
      // the app sends its push token with the applications made on this phone (ref + mobile, both needed)
      const token = str(a.token, 400), platform = String(a.platform);
      need(/^[\w:.-]{20,400}$/.test(token) && ['android', 'ios'].includes(platform), 'Invalid request.');
      const list = (Array.isArray(a.refs) ? a.refs : []).slice(0, 10)
        .map((r: any) => ({ ref: str(r?.ref, 20).toUpperCase(), mobile: str(r?.mobile, 10) }))
        .filter((r: { ref: string; mobile: string }) => /^DK[A-Z0-9]{6}$/.test(r.ref) && isMobile(r.mobile));
      if (!list.length) return 0;
      if ((await recentOtp('device', 'ip', ip, 10)) >= 30) throw new RpcError('Too many requests. Please try again later.', 429);
      await logOtp('device', list[0].mobile, ip);
      let n = 0;
      for (const r of list) {
        const lead = (await db().query('select id from leads where ref = $1 and mobile = $2 and erased_at is null', [r.ref, r.mobile])).rows[0];
        if (!lead) continue;
        await db().query(`insert into app_devices (token, platform, lead_id) values ($1, $2, $3)
          on conflict (token, lead_id) do update set platform = excluded.platform, last_error = null, updated_at = now()`, [token, platform, lead.id]);
        n++;
      }
      return n;
    }
    case 'unregister_device': {
      const token = str(a.token, 400);
      if (/^[\w:.-]{20,400}$/.test(token)) await db().query('delete from app_devices where token = $1', [token]);
      return true;
    }
    case 'upload_link_info': {
      const token = str(a.p_token, 80);
      if (!/^[\w-]{20,80}$/.test(token)) return [];
      const r = (await db().query(
        `select l.id, l.name, l.ref, l.product, u.expires_at from upload_links u join leads l on l.id = u.lead_id
         where u.token = $1 and u.revoked_at is null and u.expires_at > now() and l.erased_at is null`, [token])).rows[0];
      if (!r) return [];
      const docs = (await db().query('select doc_type, status, reject_reason as reason from lead_documents where lead_id = $1 order by created_at', [r.id])).rows;
      return [{ first_name: String(r.name || '').split(' ')[0], ref: r.ref, product: r.product, expires_at: r.expires_at, uploaded: docs }];
    }

    /* ----- team ----- */
    case 'create_upload_link': {
      need(isStaff(who), 'Please sign in again.', 401);
      const days = Math.max(1, Math.min(30, Number(a.p_days) || 7));
      return tx(who, who!.email, async (ctx) => {
        const lead = await leadForStaff(ctx, who!, String(a.p_lead));
        const token = randomBytes(18).toString('base64url');
        await ctx.client.query(`insert into upload_links (lead_id, token, expires_at, created_by) values ($1, $2, now() + make_interval(days => $3), $4)`, [lead.id, token, days, who!.name]);
        await ctx.client.query('insert into lead_activity (lead_id, kind, text, actor) values ($1, $2, $3, $4)', [lead.id, 'update', `Upload link created (valid ${days} days)`, who!.name]);
        return token;
      });
    }
    case 'revoke_upload_links': {
      need(isStaff(who), 'Please sign in again.', 401);
      return tx(who, who!.email, async (ctx) => {
        const lead = await leadForStaff(ctx, who!, String(a.p_lead));
        await ctx.client.query('update upload_links set revoked_at = now() where lead_id = $1 and revoked_at is null', [lead.id]);
        await ctx.client.query('insert into lead_activity (lead_id, kind, text, actor) values ($1, $2, $3, $4)', [lead.id, 'update', 'Upload links switched off', who!.name]);
        return null;
      });
    }
    case 'erase_lead_personal_data': {
      need(who && who.via === 'session' && who.role === 'admin', 'Only an admin can erase personal data.', 403);
      const reason = str(a.p_reason, 300);
      need(reason.length >= 3, 'Write the reason for erasing.');
      return tx(who, who!.email, async (ctx) => {
        const lead = await leadForStaff(ctx, who!, String(a.p_lead));
        await ctx.client.query(`delete from stored_files where path like $1`, [`${lead.id}/%`]);
        await ctx.client.query('delete from lead_documents where lead_id = $1', [lead.id]);
        await ctx.client.query('delete from app_devices where lead_id = $1', [lead.id]);
        await ctx.client.query('update upload_links set revoked_at = coalesce(revoked_at, now()) where lead_id = $1', [lead.id]);
        await ctx.client.query(`update outbound_messages set status = 'skipped', body = '(erased)', to_mobile = null, to_email = null where lead_id = $1`, [lead.id]);
        await ctx.client.query(
          `update leads set name = 'Erased customer', mobile = '', email = null, city = null, pincode = null, employer = null, business_name = null,
             message = null, purpose = null, income = null, utm = null, ip = null, user_agent = null, consent_comms = false, extra = '{}',
             erased_at = now(), updated_at = now() where id = $1`, [lead.id]);
        await ctx.client.query('insert into lead_activity (lead_id, kind, text, actor) values ($1, $2, $3, $4)', [lead.id, 'update', `Personal data erased. Reason: ${reason}`, who!.name]);
        await ctx.client.query('insert into audit_log (table_name, row_id, action, actor, changes) values ($1,$2,$3,$4,$5)', ['leads', lead.id, 'update', who!.email, JSON.stringify({ personal_data: { old: 'kept', new: `erased (${reason})` } })]);
        return null;
      });
    }

    /* ----- partner portal ----- */
    case 'partner_me': {
      const { client, p } = await partnerOf(who);
      client.release();
      if (!p) return [];
      const { pan, bank_account, gstin, notes, extra, ...rest } = p;
      return [{ ...rest, pan_last4: pan ? String(pan).slice(-4) : null, bank_last4: bank_account ? String(bank_account).slice(-4) : null }];
    }
    case 'partner_leads': {
      const { client } = await partnerOf(who);
      try {
        return (await client.query(
          `select id, ref, name, right(mobile, 4) as mobile_last4, city, product, card_name, status, amount, sanctioned_amount, disbursed_amount, lender, created_at, updated_at
           from leads where partner_id = $1 order by created_at desc limit 2000`, [who!.partner_id])).rows;
      } finally { client.release(); }
    }
    case 'partner_earnings': {
      const { client } = await partnerOf(who);
      try {
        const r = await client.query(
          `select c.*, l.ref, l.name from commissions c left join leads l on l.id = c.lead_id where c.partner_id = $1 order by c.disbursed_on desc nulls last`, [who!.partner_id]);
        return r.rows.map((row) => {
          const o = out('commissions', row);
          for (const k of ['commission_amount', 'rate_pct', 'flat_amount', 'lender_status', 'received_on', 'lender_id']) delete o[k];
          return o;
        });
      } finally { client.release(); }
    }
    case 'partner_submit_lead': {
      const { client, p: partner } = await partnerOf(who);
      client.release();
      need(partner && partner.status === 'active', 'Your partner account is not active yet. Please contact DigiKarz.', 403);
      const p = (a.p || {}) as Record<string, unknown>;
      need(p.consent === true, 'Please confirm the customer agreed to be contacted.');
      const l = leadFields({ ...p, consent_comms: true });
      checkLead(l);
      const row = await tx(who, who!.email, (ctx) => insertRow(ctx, 'leads', { ...l, source: 'partner', partner_id: partner.id }));
      return row.ref;
    }
    case 'partner_lead_docs': {
      const { client } = await partnerOf(who);
      try {
        const id = String(a.p_lead || '');
        need(/^[0-9a-f-]{36}$/i.test(id), 'Invalid lead.');
        return (await client.query(
          `select d.id, d.doc_type, d.status, d.reject_reason, d.file_name, d.created_at from lead_documents d join leads l on l.id = d.lead_id
           where d.lead_id = $1 and l.partner_id = $2 order by d.created_at`, [id, who!.partner_id])).rows;
      } finally { client.release(); }
    }
  }
  throw new RpcError('Unknown function.', 404);
}
