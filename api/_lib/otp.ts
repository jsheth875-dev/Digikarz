/**
 * "This mobile was verified by OTP" proof that the browser carries between steps.
 * HMAC-signed by the server, so it cannot be faked; valid for 3 hours.
 * Key: OTP_PROOF_SECRET, or (if not set) derived from SLIQ_CLIENT_SECRET.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './http.js';

const TTL_SECONDS = 3 * 60 * 60;
const key = () => env('OTP_PROOF_SECRET', false) || createHash('sha256').update(`dk-otp-proof|${env('SLIQ_CLIENT_SECRET')}`).digest('hex');
const sign = (payload: string) => createHmac('sha256', key()).update(payload).digest('base64url');

export function makeOtpProof(mobile10: string): string {
  const payload = `${mobile10}.${Math.floor(Date.now() / 1000) + TTL_SECONDS}`;
  return `${payload}.${sign(payload)}`;
}

export function otpProofValid(proof: unknown, mobile10: string): boolean {
  if (typeof proof !== 'string' || proof.length > 200) return false;
  const [m, exp, sig] = proof.split('.');
  if (m !== mobile10 || !exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(`${m}.${exp}`));
  return a.length === b.length && timingSafeEqual(a, b);
}
