/**
 * Push notifications to the DigiKarz mobile app.
 *  Android: Firebase Cloud Messaging (HTTP v1). Vercel setting FCM_SERVICE_ACCOUNT = the Firebase
 *           service-account JSON (Firebase console → Project settings → Service accounts → Generate key),
 *           pasted as-is or base64-encoded.
 *  iPhone:  Apple Push Notification service, directly. Vercel settings APNS_KEY (contents of the .p8 key
 *           file), APNS_KEY_ID, APPLE_TEAM_ID; APNS_SANDBOX=true only for builds run from Xcode.
 * Phones are stored in app_devices (the app registers them after the customer applies).
 * Texts are short and never contain personal details, because they show on the lock screen.
 */
import { createSign, sign as edSign } from 'node:crypto';
import http2 from 'node:http2';
import { env } from './http.js';

type Client = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };
export type Push = { title: string; body: string; url?: string };

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

/* ---------- settings ---------- */

function fcmAccount(): { client_email: string; private_key: string; project_id: string } | null {
  const raw = env('FCM_SERVICE_ACCOUNT', false);
  if (!raw) return null;
  try {
    const j = JSON.parse(raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8'));
    return j.client_email && j.private_key && j.project_id ? j : null;
  } catch { return null; }
}
function apnsKey(): { key: string; keyId: string; team: string } | null {
  const key = env('APNS_KEY', false).replace(/\\n/g, '\n'), keyId = env('APNS_KEY_ID', false), team = env('APPLE_TEAM_ID', false);
  return key && keyId && team ? { key, keyId, team } : null;
}
export const pushReady = () => ({ android: !!fcmAccount(), ios: !!apnsKey() });

/* ---------- Android (FCM) ---------- */

let fcmToken: { value: string; exp: number } | null = null;
async function fcmAccess(a: NonNullable<ReturnType<typeof fcmAccount>>): Promise<string> {
  if (fcmToken && fcmToken.exp > Date.now() + 60_000) return fcmToken.value;
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({ iss: a.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = createSign('RSA-SHA256').update(`${head}.${claim}`).sign(a.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${sig}` }),
    signal: AbortSignal.timeout(10_000),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(`Firebase sign-in failed (${r.status})`);
  fcmToken = { value: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return fcmToken.value;
}

/** 'ok' | 'gone' (token no longer valid: delete it) | error text */
async function sendAndroid(token: string, p: Push): Promise<string> {
  const a = fcmAccount();
  if (!a) return 'Android notifications are not set up (FCM_SERVICE_ACCOUNT)';
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${a.project_id}/messages:send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${await fcmAccess(a)}` },
    body: JSON.stringify({ message: { token, notification: { title: p.title, body: p.body }, data: p.url ? { url: p.url } : {}, android: { priority: 'high' } } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (r.ok) return 'ok';
  const t = await r.text().catch(() => '');
  if (r.status === 404 || /UNREGISTERED|registration-token-not-registered/.test(t)) return 'gone';
  if (r.status === 400 && /INVALID_ARGUMENT/.test(t) && /token/i.test(t)) return 'gone';
  return `FCM ${r.status}: ${t.slice(0, 160)}`;
}

/* ---------- iPhone (APNs) ---------- */

let apnsJwt: { value: string; at: number } | null = null;
function apnsAuth(k: NonNullable<ReturnType<typeof apnsKey>>): string {
  if (apnsJwt && Date.now() - apnsJwt.at < 40 * 60_000) return apnsJwt.value;   // Apple: refresh every 20-60 min
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: k.keyId }));
  const claim = b64url(JSON.stringify({ iss: k.team, iat: Math.floor(Date.now() / 1000) }));
  const sig = edSign('sha256', Buffer.from(`${head}.${claim}`), { key: k.key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  apnsJwt = { value: `${head}.${claim}.${sig}`, at: Date.now() };
  return apnsJwt.value;
}

function sendIos(token: string, p: Push): Promise<string> {
  const k = apnsKey();
  if (!k) return Promise.resolve('iPhone notifications are not set up (APNS_KEY, APNS_KEY_ID, APPLE_TEAM_ID)');
  const host = env('APNS_SANDBOX', false) === 'true' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com';
  return new Promise((resolve) => {
    let done = false;
    const finish = (v: string) => { if (!done) { done = true; try { s.close(); } catch { /* closed */ } resolve(v); } };
    const s = http2.connect(host);
    s.on('error', (e) => finish(`APNs: ${e.message}`));
    s.setTimeout(10_000, () => finish('APNs: timed out'));
    const req = s.request({
      ':method': 'POST', ':path': `/3/device/${token}`,
      authorization: `bearer ${apnsAuth(k)}`, 'apns-topic': env('APNS_TOPIC', false) || 'com.digikarz.app',
      'apns-push-type': 'alert', 'apns-priority': '10', 'content-type': 'application/json',
    });
    let status = 0, body = '';
    req.on('response', (h) => { status = Number(h[':status']); });
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      if (status === 200) return finish('ok');
      if (status === 410 || /BadDeviceToken|Unregistered|DeviceTokenNotForTopic/.test(body)) return finish('gone');
      finish(`APNs ${status}: ${body.slice(0, 160)}`);
    });
    req.on('error', (e) => finish(`APNs: ${e.message}`));
    req.end(JSON.stringify({ aps: { alert: { title: p.title, body: p.body }, sound: 'default' }, url: p.url }));
  });
}

/* ---------- send to every phone registered for an application ---------- */

export async function pushToLead(client: Client, leadId: string, p: Push): Promise<number> {
  const ready = pushReady();
  if (!ready.android && !ready.ios) return 0;
  const devices = (await client.query('select id, token, platform from app_devices where lead_id = $1', [leadId])).rows;
  let sent = 0;
  for (const d of devices) {
    if ((d.platform === 'android' && !ready.android) || (d.platform === 'ios' && !ready.ios)) continue;
    let r: string;
    try { r = d.platform === 'ios' ? await sendIos(d.token, p) : await sendAndroid(d.token, p); }
    catch (e) { r = String((e as Error).message || e).slice(0, 200); }
    if (r === 'ok') { sent++; await client.query('update app_devices set last_error = null, updated_at = now() where id = $1', [d.id]); }
    else if (r === 'gone') await client.query('delete from app_devices where id = $1', [d.id]);
    else { console.error('push failed', d.platform, r); await client.query('update app_devices set last_error = $2, updated_at = now() where id = $1', [d.id, r]); }
  }
  return sent;
}
