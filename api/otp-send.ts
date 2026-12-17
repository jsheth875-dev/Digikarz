/**
 * POST /api/otp-send  { mobile }
 * "Send OTP" on the Apply page. SLiQ sends the SMS; we return only otp_ref.
 * Limits: 3 per mobile and 10 per IP every 15 minutes.
 */
import { clientIp, fail, isMobile, json, originAllowed, readJson, str } from './_lib/http.js';
import { logOtp, recentOtp } from './_lib/db.js';
import { sendSliqOtp } from './_lib/sliq.js';

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const b = await readJson(req);
  if (!b) return fail(400, 'Invalid request.');
  const mobile = str(b.mobile, 10);
  if (!isMobile(mobile)) return fail(400, 'Enter a valid 10-digit mobile number.');
  const ip = clientIp(req);
  try {
    if ((await recentOtp('send', 'mobile', mobile, 15)) >= 3 || (await recentOtp('send', 'ip', ip, 15)) >= 10) {
      return fail(429, 'Too many OTP requests. Please wait 15 minutes and try again.');
    }
    await logOtp('send', mobile, ip);
    const otpRef = await sendSliqOtp(mobile);
    return json({ ok: true, otpRef });
  } catch (e) {
    console.error(e);
    return fail(502, 'We could not send the OTP right now.');
  }
}
