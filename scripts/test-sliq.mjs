#!/usr/bin/env node
/**
 * Live test of SLiQ's UAT endpoints. Run from the project folder:
 *
 *   SLIQ_CLIENT_ID=... SLIQ_CLIENT_SECRET=... SLIQ_SOURCE_CODE="Arham Share" \
 *   TEST_MOBILE=9999999999 node scripts/test-sliq.mjs
 *
 * Optional: SLIQ_TOKEN_URL, SLIQ_SDK_URL (default to the UAT values from SLiQ's guide).
 * Secrets are read from the environment and never printed.
 */
const TOKEN_URL = process.env.SLIQ_TOKEN_URL || 'https://api-uat.valuenable.in/lamf/customer/generate-sdk-token';
const SDK_URL = process.env.SLIQ_SDK_URL || 'https://uat-las.sliqfin.com/sdk/las.js';
const API_BASE = new URL(TOKEN_URL).origin;
const { SLIQ_CLIENT_ID: id, SLIQ_CLIENT_SECRET: secret, SLIQ_SOURCE_CODE: source = 'Arham Share' } = process.env;
const mobile = process.env.TEST_MOBILE || '9999999999';

const results = [];
const log = (name, pass, detail) => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}\n      ${detail}\n`); };
const mask = (s) => (typeof s === 'string' && s.length > 16 ? `${s.slice(0, 10)}…(${s.length} chars)` : s);

async function call(url, body, headers = {}) {
  const t = Date.now();
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: r.status, ms: Date.now() - t, json, text };
}

// 1. SDK script
try {
  const r = await fetch(SDK_URL, { signal: AbortSignal.timeout(20_000) });
  const js = await r.text();
  const hasClass = /SliqSDK/.test(js);
  const methods = ['init', 'launch', 'closeSliqSdk'].filter((m) => js.includes(m));
  log('SDK script loads', r.ok && hasClass, `HTTP ${r.status}, ${js.length} bytes, defines SliqSDK: ${hasClass}, mentions: ${methods.join(', ')}`);
} catch (e) { log('SDK script loads', false, String(e)); }

if (!id || !secret) {
  console.log('SKIP  token tests: set SLIQ_CLIENT_ID and SLIQ_CLIENT_SECRET'); process.exit(1);
}

// 2. Token with correct credentials (UAT OTP bypass on)
let token = '', reqId = '';
try {
  const r = await call(TOKEN_URL, { clientId: id, clientSecret: secret, source_code: source, phoneNumber: `+91${mobile}`, verificationTime: new Date().toISOString() });
  token = r.json?.data?.token || '';
  const raw = r.json?.data?.req_id; reqId = Array.isArray(raw) ? raw[0] : raw || '';
  log('Generate SDK token', r.status === 200 && r.json?.status === 'success' && !!token,
    `HTTP ${r.status} in ${r.ms} ms, status=${r.json?.status}, token=${mask(token)}, req_id=${JSON.stringify(raw)}, message=${r.json?.message ?? r.text.slice(0, 200)}`);
  if (token.split('.').length === 3) {
    const p = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    const exp = p.exp ? `${Math.round((p.exp * 1000 - Date.now()) / 60000)} min from now` : 'none';
    console.log(`      token claims: ${Object.keys(p).join(', ')}; expires: ${exp}\n`);
  }
} catch (e) { log('Generate SDK token', false, String(e)); }

// 3. Token without OTP bypass (what production does)
try {
  const r = await call(TOKEN_URL, { clientId: id, clientSecret: secret, source_code: source, phoneNumber: `+91${mobile}` });
  log('Generate token without verificationTime', r.status === 200 && r.json?.status === 'success', `HTTP ${r.status}, status=${r.json?.status}, message=${r.json?.message ?? r.text.slice(0, 200)}`);
} catch (e) { log('Generate token without verificationTime', false, String(e)); }

// 4. Wrong secret must be rejected
try {
  const r = await call(TOKEN_URL, { clientId: id, clientSecret: 'wrong-secret', source_code: source, phoneNumber: `+91${mobile}` });
  const rejected = !(r.status === 200 && r.json?.status === 'success');
  log('Wrong secret is rejected', rejected, `HTTP ${r.status}, body=${r.text.slice(0, 200)}`);
} catch (e) { log('Wrong secret is rejected', false, String(e)); }

// 5. Bad phone number must be rejected
try {
  const r = await call(TOKEN_URL, { clientId: id, clientSecret: secret, source_code: source, phoneNumber: '+91123' });
  const rejected = !(r.status === 200 && r.json?.status === 'success');
  log('Invalid phone is rejected', rejected, `HTTP ${r.status}, body=${r.text.slice(0, 200)}`);
} catch (e) { log('Invalid phone is rejected', false, String(e)); }

// 6. Does the SDK token work on the LAMF customer APIs? (informational)
if (token && reqId) {
  try {
    const r = await call(`${API_BASE}/lamf/customer/get-mf-details`, { req_id: reqId }, { authorization: `Bearer ${token}` });
    console.log(`INFO  get-mf-details with SDK token: HTTP ${r.status}, status=${r.json?.status}, message=${r.json?.message ?? r.text.slice(0, 200)}\n`);
  } catch (e) { console.log(`INFO  get-mf-details: ${e}\n`); }
}

const failed = results.filter((r) => !r.pass).length;
console.log(`${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
