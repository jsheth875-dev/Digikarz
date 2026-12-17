/**
 * POST /api/sliq-token
 * Loan against shares / mutual funds:
 *  1. validate + rate-limit
 *  2. save the lead in OUR database first (so we keep it even if SLiQ fails)
 *  3. ask SLiQ for an SDK token (server-side, secret stays here)
 *  4. store SLiQ's req_id on the lead (to match SLiQ's reports / payouts later)
 *  5. return only { token, reqId } to the browser
 * If the customer already verified the OTP on our Apply page (otp_proof + sliq_token from /api/otp-verify),
 * that SLiQ token is reused, so the SLiQ journey opens without a second OTP.
 */
import { clientIp, cleanUtm, fail, isMobile, json, originAllowed, readJson, str } from './_lib/http.js';
import { insertLead, recentCount, updateLead, type Lead } from './_lib/db.js';
import { notifyTeam } from './_lib/notify.js';
import { generateSliqToken, sliqTokenUsable } from './_lib/sliq.js';
import { otpProofValid } from './_lib/otp.js';

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const b = await readJson(req);
  if (!b) return fail(400, 'Invalid request.');
  if (str(b.website)) return fail(400, 'Invalid request.'); // honeypot

  const name = str(b.name, 100);
  const mobile = str(b.mobile, 10);
  if (name.length < 2) return fail(400, 'Enter your name.');
  if (!isMobile(mobile)) return fail(400, 'Enter a valid 10-digit mobile number.');
  if (b.consent_contact !== true || b.consent_share !== true) return fail(400, 'Please tick both boxes to continue.');

  const verified = otpProofValid(b.otp_proof, mobile);
  const ownToken = str(b.sliq_token, 4000);
  const reuse = verified && !!ownToken && sliqTokenUsable(ownToken, mobile);

  const ip = clientIp(req);
  let leadId = '';
  try {
    if ((await recentCount('mobile', mobile, 10)) >= 3 || (await recentCount('ip', ip, 10)) >= 15) {
      return fail(429, 'Too many attempts. Please try again in a few minutes.');
    }
    const lead: Lead = {
      product: 'securities', name, mobile,
      amount: Number(String(b.amount ?? '').replace(/\D/g, '')) || null,
      pledge_type: str(b.pledge_type, 40) || undefined,
      consent_contact: true, consent_share: true,
      status: 'journey_starting', partner: 'sliq', mobile_verified: verified,
      utm: cleanUtm(b.utm), page: str(b.page, 200) || undefined,
      ip, user_agent: str(req.headers.get('user-agent'), 300),
    };
    leadId = await insertLead(lead);

    try {
      const { token, reqId, otpRef } = reuse
        ? { token: ownToken, reqId: str(b.sliq_req_id, 64), otpRef: '' }
        : await generateSliqToken(mobile);
      const status = token ? 'journey_started' : 'otp_sent';
      await updateLead(leadId, { status, partner_req_id: reqId || undefined });
      await notifyTeam({ ...lead, status, partner_req_id: reqId || undefined }, leadId);
      // Production returns only otpRef (no token): the SDK then asks the customer for the OTP.
      return json({ ok: true, token, reqId, otpRef, leadId });
    } catch (e) {
      console.error(e);
      await updateLead(leadId, { status: 'partner_error', partner_error: String(e).slice(0, 500) }).catch(() => {});
      await notifyTeam({ ...lead, status: 'partner_error (call this customer)' }, leadId);
      // Lead is saved; tell the browser to fall back to "we'll call you".
      return json({ ok: false, error: 'partner_unavailable', leadId }, 502);
    }
  } catch (e) {
    console.error(e);
    return fail(500, 'We could not start your application right now. Please try again.');
  }
}
