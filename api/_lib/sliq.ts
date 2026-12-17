/**
 * Server-side call to SLiQ's token API. The client secret never leaves the server.
 * Request/response shape from "SLiQ JavaScript SDK – Integration Guide" section 3.
 */
import { env } from './http.js';

/**
 * Two shapes, confirmed against SLiQ UAT:
 *  - with verificationTime (UAT OTP bypass): { token, req_id: [..], ...profile }
 *  - without it (production):                { otp_ref }  -> SLiQ has SMSed an OTP; the SDK asks for it
 */
export type SliqToken = { token: string; reqId: string; otpRef: string };

export async function generateSliqToken(mobile10: string, opts: { allowBypass?: boolean } = {}): Promise<SliqToken> {
  const isProd = env('SLIQ_ENV', false) === 'production';
  const body: Record<string, string> = {
    clientId: env('SLIQ_CLIENT_ID'),
    clientSecret: env('SLIQ_CLIENT_SECRET'),
    source_code: env('SLIQ_SOURCE_CODE'),
    phoneNumber: `+91${mobile10}`,
  };
  // OTP bypass is a UAT-only testing aid. It is never sent in production,
  // so in production SLiQ verifies the customer's mobile with its own OTP.
  if (opts.allowBypass !== false && !isProd && env('SLIQ_OTP_BYPASS', false) === 'true') body.verificationTime = new Date().toISOString();

  const r = await fetch(env('SLIQ_TOKEN_URL'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await r.text();
  let data: any = null;
  try { data = JSON.parse(text); } catch { /* not JSON */ }

  const token: string = data?.data?.token || '';
  const otpRef: string = data?.data?.otp_ref || '';
  const rawReq = data?.data?.req_id;
  // Guide shows req_id as an array; accept a plain string too.
  const reqId = Array.isArray(rawReq) ? String(rawReq[0] ?? '') : rawReq ? String(rawReq) : '';

  if (!r.ok || data?.status !== 'success' || (!token && !otpRef)) {
    // Never log the request body: it contains the client secret.
    throw new Error(`SLiQ token API failed: HTTP ${r.status} ${text.slice(0, 300)}`);
  }
  return { token, reqId, otpRef };
}

/** Base URL of SLiQ's API: SLIQ_API_BASE, else taken from SLIQ_TOKEN_URL (UAT https://api-uat.valuenable.in, production https://api.valuenable.in). */
export function sliqApiBase(): string {
  return (env('SLIQ_API_BASE', false) || new URL(env('SLIQ_TOKEN_URL')).origin).replace(/\/$/, '');
}

/**
 * Step 1 of our own OTP screen: SLiQ sends the SMS (token API without verificationTime) and gives us otp_ref.
 * Never uses the UAT bypass, so the customer always gets a real OTP.
 */
export async function sendSliqOtp(mobile10: string): Promise<string> {
  const { otpRef } = await generateSliqToken(mobile10, { allowBypass: false });
  if (!otpRef) throw new Error('SLiQ did not return otp_ref');
  return otpRef;
}

export type SliqLogin = { token: string; reqId: string; sharesReqId: string; kycStatus: string | null; name: string };
export class OtpError extends Error { constructor(public code: 'otp_incorrect' | 'otp_expired') { super(code); } }

/**
 * Step 2: verify the OTP the customer typed on OUR page with SLiQ's login API
 * (POST /lamf/customer/login, "1.2 Verify OTP / Login API" in SLiQ's LAMF API Stack).
 * Returns SLiQ's customer token (same kind of token the SDK takes, valid 30 minutes).
 */
export async function verifySliqOtp(mobile10: string, otpRef: string, otp: string, ip?: string): Promise<SliqLogin> {
  const r = await fetch(`${sliqApiBase()}/lamf/customer/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(ip ? { 'x-public-ip': ip } : {}) },
    body: JSON.stringify({ phone_number: `+91${mobile10}`, otp_ref: otpRef, otp, source: env('SLIQ_SOURCE_CODE', false) || 'web' }),
    signal: AbortSignal.timeout(15_000),
  });
  const text = await r.text();
  let data: any = null;
  try { data = JSON.parse(text); } catch { /* not JSON */ }
  const msg = String(data?.message || '').toLowerCase();
  if (r.status === 403 || r.status === 400) {
    if (msg.includes('incorrect') || msg.includes('invalid otp')) throw new OtpError('otp_incorrect');
    if (msg.includes('expired')) throw new OtpError('otp_expired');
  }
  const d = data?.data;
  if (!r.ok || data?.status !== 'success' || !d?.token) throw new Error(`SLiQ login API failed: HTTP ${r.status} ${text.slice(0, 200)}`);
  const first = (v: unknown) => (Array.isArray(v) ? String(v[0] ?? '') : v ? String(v) : '');
  return { token: d.token, reqId: first(d.req_id), sharesReqId: first(d.shares_req_id), kycStatus: d.kyc_status ?? null, name: d.name || '' };
}

/** True if a SLiQ token belongs to this mobile and has at least `minSeconds` left (reads the token's claims). */
export function sliqTokenUsable(token: string, mobile10: string, minSeconds = 120): boolean {
  try {
    const c = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return c.mobile === `+91${mobile10}` && typeof c.exp === 'number' && c.exp - Date.now() / 1000 > minSeconds;
  } catch { return false; }
}
