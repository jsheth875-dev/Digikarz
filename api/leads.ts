/**
 * POST /api/leads
 * Saves a lead (personal / business / insurance / cards) or a contact-form message,
 * then emails your team. Used for every product that has no live partner API yet.
 */
import { clientIp, cleanUtm, fail, isEmail, isMobile, isPincode, json, originAllowed, readJson, str } from './_lib/http.js';
import { insertLead, recentCount, type Lead } from './_lib/db.js';
import { notifyCustomer, notifyTeam } from './_lib/notify.js';
import { otpProofValid } from './_lib/otp.js';

const PRODUCTS = ['personal', 'business', 'insurance', 'cards', 'securities', 'contact'] as const;

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const b = await readJson(req);
  if (!b) return fail(400, 'Invalid request.');
  if (str(b.website)) return json({ ok: true, id: 'ok' }); // honeypot: bots fill hidden field, humans don't

  const product = str(b.product) as Lead['product'];
  if (!PRODUCTS.includes(product)) return fail(400, 'Choose a product.');

  const name = str(b.name, 100);
  const mobile = str(b.mobile, 10);
  const email = str(b.email, 150);
  const pincode = str(b.pincode, 6);
  const amount = Number(String(b.amount ?? '').replace(/\D/g, '')) || null;

  if (name.length < 2) return fail(400, 'Enter your name.');
  if (product === 'contact') {
    if (!isEmail(email)) return fail(400, 'Enter a valid email.');
    if (str(b.message, 2000).length < 10) return fail(400, 'Please write at least 10 characters.');
  } else {
    if (!isMobile(mobile)) return fail(400, 'Enter a valid 10-digit mobile number.');
    if (email && !isEmail(email)) return fail(400, 'Enter a valid email.');
    if (pincode && !isPincode(pincode)) return fail(400, 'Enter a valid PIN code.');
    if (b.consent_contact !== true) return fail(400, 'Please agree to be contacted.');
  }

  const ip = clientIp(req);
  try {
    if ((mobile && (await recentCount('mobile', mobile, 10)) >= 3) || (await recentCount('ip', ip, 10)) >= 15) {
      return fail(429, 'Too many requests. Please try again in a few minutes.');
    }
    const lead: Lead = {
      product, name, mobile: mobile || undefined, email: email || undefined, pincode: pincode || undefined, amount,
      business_name: str(b.business_name, 150) || undefined,
      pledge_type: str(b.pledge_type, 40) || undefined,
      topic: str(b.topic, 60) || undefined,
      message: str(b.message, 2000) || undefined,
      consent_contact: b.consent_contact === true || product === 'contact',
      consent_share: b.consent_share === true,
      status: 'new',
      mobile_verified: !!mobile && otpProofValid(b.otp_proof, mobile),
      utm: cleanUtm(b.utm),
      page: str(b.page, 200) || undefined,
      ip, user_agent: str(req.headers.get('user-agent'), 300),
    };
    const id = await insertLead(lead);
    await Promise.all([notifyTeam(lead, id), notifyCustomer(lead)]);
    return json({ ok: true, id });
  } catch (e) {
    console.error(e);
    return fail(500, 'We could not save your details right now. Please try again.');
  }
}
