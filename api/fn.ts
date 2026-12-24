/**
 * POST /api/fn?name=sliq-token  { ref, mobile, event?, otp_proof?, sliq_token?, sliq_req_id? }
 * Loan against investments: after the lead is saved (submit_lead gives the ref), the browser asks for a
 * SLiQ SDK token here. The client secret stays on the server.
 *  - If the customer already verified their mobile with OTP on our Apply page, that SLiQ login token is
 *    reused, so the SLiQ journey opens without a second OTP.
 *  - UAT with SLIQ_OTP_BYPASS=true: token straight away. Production: SLiQ SMSes an OTP and returns otpRef;
 *    the SDK then asks the customer for that OTP.
 * GET /api/fn?name=assetlinks | aasa  (served as /.well-known/assetlinks.json and
 *   /.well-known/apple-app-site-association, see vercel.json): tell Android and iPhone that the DigiKarz
 *   app may open www.digikarz.com links. Vercel settings: ANDROID_CERT_SHA256 (from Play Console →
 *   App integrity → App signing; several allowed, comma-separated) and APPLE_TEAM_ID.
 * Answer: { configured, token, reqId, otpRef, sdkUrl }. sdkUrl = SLiQ's UAT or production las.js (SLIQ_SDK_URL overrides). configured=false means SLiQ is not set up: the site shows "we'll call you".
 */
import { clientIp, env, fail, isMobile, json, originAllowed, readJson, str } from './_lib/http.js';
import { one, q, recentOtp, logOtp } from './_lib/db.js';
import { generateSliqToken, sliqTokenUsable } from './_lib/sliq.js';
import { otpProofValid } from './_lib/otp.js';

const APP_ID = 'com.digikarz.app';

export async function GET(req: Request): Promise<Response> {
  const name = new URL(req.url).searchParams.get('name');
  const cache = { 'cache-control': 'public, max-age=3600' };
  if (name === 'assetlinks') {
    const prints = env('ANDROID_CERT_SHA256', false).split(/[\s,]+/).map((x) => x.trim().toUpperCase()).filter((x) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(x));
    if (!prints.length) return fail(404, 'App links are not set up yet (ANDROID_CERT_SHA256).');
    return json([{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: APP_ID, sha256_cert_fingerprints: prints } }], 200, cache);
  }
  if (name === 'aasa') {
    const team = env('APPLE_TEAM_ID', false).trim().toUpperCase();
    if (!/^[A-Z0-9]{10}$/.test(team)) return fail(404, 'Universal links are not set up yet (APPLE_TEAM_ID).');
    return json({
      applinks: {
        details: [{
          appIDs: [`${team}.${APP_ID}`],
          components: [
            { '/': '/admin*', exclude: true, comment: 'team portal stays in the browser' },
            { '/': '/api/*', exclude: true },
            { '/': '/*', comment: 'every other page opens in the app' },
          ],
        }],
      },
      webcredentials: { apps: [`${team}.${APP_ID}`] },
    }, 200, cache);
  }
  return fail(404, 'Unknown function.');
}

const sliqReady = () => ['SLIQ_TOKEN_URL', 'SLIQ_CLIENT_ID', 'SLIQ_CLIENT_SECRET', 'SLIQ_SOURCE_CODE'].every((k) => !!env(k, false));

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const name = new URL(req.url).searchParams.get('name');
  if (name !== 'sliq-token') return fail(404, 'Unknown function.');
  const b = await readJson(req);
  if (!b) return fail(400, 'Invalid request.');
  const ref = str(b.ref, 20).toUpperCase();
  const mobile = str(b.mobile, 10);
  if (!/^DK[A-Z0-9]{6}$/.test(ref) || !isMobile(mobile)) return fail(400, 'Invalid request.');
  const ip = clientIp(req);
  try {
    // only for a lead made in the last 2 hours with this mobile
    const lead = await one<{ id: string }>(`select id from leads where ref = $1 and mobile = $2 and created_at > now() - interval '2 hours'`, [ref, mobile]);
    if (!lead) return fail(404, 'Application not found.');

    if (b.event === 'closed') {
      await q(`update leads set sliq_status = 'journey_closed', updated_at = now() where id = $1`, [lead.id]);
      await q('insert into lead_activity (lead_id, kind, text, actor) values ($1, $2, $3, $4)', [lead.id, 'update', 'Customer closed the online investments journey', 'Website']);
      return json({ ok: true });
    }
    if (!sliqReady()) return json({ configured: false });
    if ((await recentOtp('sliq', 'mobile', mobile, 15)) >= 4 || (await recentOtp('sliq', 'ip', ip, 15)) >= 15)
      return fail(429, 'Too many tries. Please wait 15 minutes.');
    await logOtp('sliq', mobile, ip);

    const own = str(b.sliq_token, 4000);
    const reuse = otpProofValid(b.otp_proof, mobile) && !!own && sliqTokenUsable(own, mobile);
    const { token, reqId, otpRef } = reuse ? { token: own, reqId: str(b.sliq_req_id, 64), otpRef: '' } : await generateSliqToken(mobile);
    await q(`update leads set sliq_req_id = coalesce($2, sliq_req_id), sliq_status = $3, updated_at = now() where id = $1`, [lead.id, reqId || null, token ? 'journey_started' : 'otp_sent']);
    await q('insert into lead_activity (lead_id, kind, text, actor) values ($1, $2, $3, $4)', [lead.id, 'update', `Online investments journey opened${reqId ? ` (partner request ${reqId})` : ''}`, 'Website']);
    const sdkUrl = env('SLIQ_SDK_URL', false) || (env('SLIQ_ENV', false) === 'production' ? 'https://las.sliqfin.com/sdk/las.js' : 'https://uat-las.sliqfin.com/sdk/las.js');
    return json({ configured: true, token, reqId, otpRef, sdkUrl });
  } catch (e) {
    console.error('sliq-token', e);
    await q(`update leads set sliq_status = 'partner_error', updated_at = now() where ref = $1`, [ref]).catch(() => {});
    return fail(502, 'partner_unavailable');
  }
}
