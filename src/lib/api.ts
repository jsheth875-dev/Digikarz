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
};
/** Save a callback lead (products without a live partner API). */
export const submitLead = (lead: LeadInput) => post<{ id: string }>('leads', lead);

/** Save the lead and get a SLiQ SDK token for loan against shares / mutual funds. */
export const startSecuritiesJourney = (input: {
  name: string; mobile: string; amount?: string; pledge_type?: string;
  consent_contact: boolean; consent_share: boolean; website?: string;
}) => post<{ token: string; reqId: string; otpRef: string; leadId: string }>('sliq-token', input);

export const sendContact = (f: { name: string; email: string; topic: string; msg: string; website?: string }) =>
  post<{ id: string }>('leads', { product: 'contact', name: f.name, email: f.email, topic: f.topic, message: f.msg, website: f.website });

/* Not available yet: need a partner status API / an OTP provider. */
type NotConnected = { ok: false; reason: 'backend_not_connected'; message: string };
const nc = (what: string): NotConnected => ({ ok: false, reason: 'backend_not_connected', message: `${what} is not available yet.` });
export async function trackApplication(_id: string): Promise<NotConnected> { return nc('Online application tracking'); }
export async function login(_id: string): Promise<NotConnected> { return nc('Sign-in'); }
