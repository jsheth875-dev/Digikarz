/**
 * POST /api/otp-verify  { mobile, otpRef, otp }
 * Checks the OTP with SLiQ's login API. On success returns:
 *  - proof: our signed "mobile verified" proof (sent with the lead later)
 *  - sliqToken / reqId: SLiQ's customer token, so the SLiQ journey opens without asking for the OTP again
 * Limit: 5 wrong OTPs per mobile every 15 minutes.
 */
import { clientIp, fail, isMobile, json, originAllowed, readJson, str } from './_lib/http.js';
import { logOtp, recentOtp } from './_lib/db.js';
import { OtpError, verifySliqOtp } from './_lib/sliq.js';
import { makeOtpProof } from './_lib/otp.js';

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const b = await readJson(req);
  if (!b) return fail(400, 'Invalid request.');
  const mobile = str(b.mobile, 10);
  const otpRef = str(b.otpRef, 64);
  const otp = str(b.otp, 6);
  if (!isMobile(mobile) || !/^[\w-]{8,64}$/.test(otpRef) || !/^\d{6}$/.test(otp)) return fail(400, 'Enter the 6-digit OTP.');
  const ip = clientIp(req);
  try {
    if ((await recentOtp('verify_fail', 'mobile', mobile, 15)) >= 5) {
      return json({ ok: false, error: 'Too many wrong attempts. Please wait 15 minutes and send a new OTP.', code: 'otp_expired' }, 429);
    }
    const s = await verifySliqOtp(mobile, otpRef, otp, ip);
    return json({ ok: true, proof: makeOtpProof(mobile), sliqToken: s.token, reqId: s.reqId, sharesReqId: s.sharesReqId });
  } catch (e) {
    if (e instanceof OtpError) {
      await logOtp('verify_fail', mobile, ip).catch(() => {});
      return e.code === 'otp_incorrect'
        ? json({ ok: false, error: 'This OTP is not correct. Please check and try again.', code: e.code }, 400)
        : json({ ok: false, error: 'This OTP has expired. Please send a new OTP.', code: e.code }, 400);
    }
    console.error(e);
    return fail(502, 'We could not check the OTP right now. Please try again.');
  }
}
