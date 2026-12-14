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

export async function generateSliqToken(mobile10: string): Promise<SliqToken> {
  const isProd = env('SLIQ_ENV', false) === 'production';
  const body: Record<string, string> = {
    clientId: env('SLIQ_CLIENT_ID'),
    clientSecret: env('SLIQ_CLIENT_SECRET'),
    source_code: env('SLIQ_SOURCE_CODE'),
    phoneNumber: `+91${mobile10}`,
  };
  // OTP bypass is a UAT-only testing aid. It is never sent in production,
  // so in production SLiQ verifies the customer's mobile with its own OTP.
  if (!isProd && env('SLIQ_OTP_BYPASS', false) === 'true') body.verificationTime = new Date().toISOString();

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
