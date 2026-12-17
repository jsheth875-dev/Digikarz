/**
 * Every call from the website to our own backend (/api/* on Vercel).
 * Secrets (SLiQ client secret, database key) live only on the server.
 */
import { getUtm } from './utm';

export const API_BASE = '/api';

export type Result<T = {}> = ({ ok: true } & T) | { ok: false; error: string };

async function post<T>(path: string, body: Record<string, unknown>): Promise<Result<T>> {
  try {
    const r = await fetch(`${API_BASE}/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...body, utm: getUtm(), page: window.location.hash || '#home' }),
    });
    const data = await r.json().catch(() => null);
    if (data && typeof data === 'object') return data as Result<T>;
    return { ok: false, error: 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, error: 'You seem to be offline. Please check your connection and try again.' };
  }
}

export type LeadInput = {
  product: 'personal' | 'business' | 'insurance' | 'cards';
  name: string; mobile: string; email?: string; pincode?: string; amount?: string;
  business_name?: string; pledge_type?: string;
  consent_contact: boolean; consent_share?: boolean; website?: string;
  otp_proof?: string;
};
/** Save a callback lead (products without a live partner API). */
export const submitLead = (lead: LeadInput) => post<{ id: string }>('leads', lead);

/** Save the lead and get a SLiQ SDK token for loan against shares / mutual funds. */
export const startSecuritiesJourney = (input: {
  name: string; mobile: string; amount?: string; pledge_type?: string;
  consent_contact: boolean; consent_share: boolean; website?: string;
  otp_proof?: string; sliq_token?: string; sliq_req_id?: string;
}) => post<{ token: string; reqId: string; otpRef: string; leadId: string }>('sliq-token', input);

/* OTP on the Apply page: SLiQ sends the SMS, our backend checks it with SLiQ. */
export type OtpSent = { ok: true; message: ''; otpRef: string } | { ok: false; message: string };
export async function sendOtp(mobile: string): Promise<OtpSent> {
  const r = await post<{ otpRef: string }>('otp-send', { mobile });
  return r.ok ? { ok: true, message: '', otpRef: r.otpRef } : { ok: false, message: r.error };
}
export type OtpVerified = { proof: string; sliqToken: string; reqId: string; sharesReqId: string };
export const verifyOtp = (mobile: string, otpRef: string, otp: string) =>
  post<OtpVerified>('otp-verify', { mobile, otpRef, otp }) as Promise<({ ok: true } & OtpVerified) | { ok: false; error: string; code?: string }>;

export const sendContact = (f: { name: string; email: string; topic: string; msg: string; website?: string }) =>
  post<{ id: string }>('leads', { product: 'contact', name: f.name, email: f.email, topic: f.topic, message: f.msg, website: f.website });

/* Same placeholders as the original static site (KYC, offers, tracking, login are not live yet). */
export type NotConnected = { ok: false; reason: 'backend_not_connected'; message: string };
const nc = (what: string): NotConnected => ({
  ok: false,
  reason: 'backend_not_connected',
  message: `${what} is not available in this preview because no backend is connected.`,
});
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function startKyc(): Promise<NotConnected> { await wait(800); return nc('KYC verification'); }
export async function fetchOffers(): Promise<NotConnected> { await wait(900); return nc('Lender offers'); }
export async function trackApplication(_id: string): Promise<NotConnected> { await wait(800); return nc('Application tracking'); }
export async function login(_id: string): Promise<NotConnected> { await wait(700); return nc('Sign-in'); }
