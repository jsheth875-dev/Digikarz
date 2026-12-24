/**
 * DigiKarz backend client for the browser.
 *
 * The 11 December site was written against Supabase. This file gives the site the same calls
 * (from(), rpc(), functions.invoke(), storage, auth) but sends them to our own /api functions on
 * Vercel, which store everything in Neon. Nothing secret is in this file.
 *
 *  from(table)...          -> POST /api/db
 *  rpc(fn, args)           -> POST /api/rpc
 *  functions.invoke(name)  -> POST /api/fn  (sliq-token), chunked upload (customer-upload)
 *  storage.from(bucket)    -> /api/storage (files up to 10 MB, sent in 3 MB pieces)
 *  auth.*                  -> POST /api/auth
 *
 * Also: sendOtp / verifyOtp for the Apply page (OTP is sent and checked by SLiQ through /api/otp-*).
 */

const SESSION_KEY = 'dk_session';
const OTP_KEY = 'dk_otp';
const PART = 3 * 1024 * 1024;

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* private mode */ } },
};
const sstore = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

function session() {
  const s = store.get(SESSION_KEY);
  if (!s || !s.access_token || (s.expires_at && s.expires_at * 1000 < Date.now())) return null;
  return s;
}

async function request(path, { body, raw, method = 'POST', auth = true } = {}) {
  const headers = {};
  const s = auth ? session() : null;
  if (s) headers.authorization = `Bearer ${s.access_token}`;
  if (!raw) headers['content-type'] = 'application/json';
  let res;
  try {
    res = await fetch(path, { method, headers, body: raw ? raw : body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    return { ok: false, status: 0, error: { message: 'Could not reach DigiKarz. Check your internet connection and try again.' } };
  }
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok || (data && data.ok === false)) {
    if (res.status === 401 && s && s.kind !== 'reset') store.del(SESSION_KEY);
    return { ok: false, status: res.status, data, error: { message: (data && data.error) || `Request failed (${res.status})`, status: res.status } };
  }
  return { ok: true, status: res.status, data };
}

/* ---------------- tables ---------------- */

class Query {
  constructor(table) {
    this.q = { table, op: 'select', filters: [], order: [] };
    this.mode = null;
  }
  select(columns = '*', opts = {}) {
    if (this.q.op === 'select') {
      this.q.columns = columns;
      if (opts.count) this.q.count = true;
      if (opts.head) this.q.head = true;
    }
    return this;
  }
  insert(values) { this.q.op = 'insert'; this.q.values = values; return this; }
  update(values) { this.q.op = 'update'; this.q.values = values; return this; }
  upsert(values, opts = {}) { this.q.op = 'upsert'; this.q.values = values; if (opts.onConflict) this.q.onConflict = opts.onConflict; return this; }
  delete() { this.q.op = 'delete'; return this; }
  filter(col, op, value) { this.q.filters.push([col, op, value]); return this; }
  eq(c, v) { return this.filter(c, 'eq', v); }
  neq(c, v) { return this.filter(c, 'neq', v); }
  gt(c, v) { return this.filter(c, 'gt', v); }
  gte(c, v) { return this.filter(c, 'gte', v); }
  lt(c, v) { return this.filter(c, 'lt', v); }
  lte(c, v) { return this.filter(c, 'lte', v); }
  like(c, v) { return this.filter(c, 'like', v); }
  ilike(c, v) { return this.filter(c, 'ilike', v); }
  is(c, v) { return this.filter(c, 'is', v); }
  in(c, v) { return this.filter(c, 'in', v); }
  match(obj) { for (const [k, v] of Object.entries(obj)) this.eq(k, v); return this; }
  order(col, opts = {}) { this.q.order.push({ col, asc: opts.ascending !== false, nullsFirst: opts.nullsFirst }); return this; }
  limit(n) { this.q.limit = n; return this; }
  range(from, to) { this.q.offset = from; this.q.limit = to - from + 1; return this; }
  single() { this.mode = 'single'; return this; }
  maybeSingle() { this.mode = 'maybe'; return this; }
  async run() {
    const r = await request('/api/db', { body: this.q });
    if (!r.ok) return { data: null, error: r.error, count: null, status: r.status };
    let data = r.data.data;
    if (this.mode && Array.isArray(data)) {
      if (data.length > 1 || (this.mode === 'single' && data.length === 0)) {
        return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' }, count: null, status: 406 };
      }
      data = data[0] ?? null;
    }
    return { data, error: null, count: r.data.count ?? null, status: r.status };
  }
  then(resolve, reject) { return this.run().then(resolve, reject); }
}

/* ---------------- files ---------------- */

async function chunkedUpload(file, start) {
  const s = await request('/api/storage?op=start', { body: start });
  if (!s.ok) return s;
  const { path, parts } = s.data;
  const tok = start.upload_token ? `&upload_token=${encodeURIComponent(start.upload_token)}` : '';
  for (let n = 0; n < parts; n++) {
    const blob = file.slice(n * PART, Math.min(file.size, (n + 1) * PART));
    let r;
    for (let attempt = 0; attempt < 3; attempt++) {
      r = await request(`/api/storage?op=part&path=${encodeURIComponent(path)}&n=${n}${tok}`, { raw: blob });
      if (r.ok || (r.status >= 400 && r.status < 500)) break;
    }
    if (!r.ok) return r;
  }
  return request('/api/storage?op=finish', { body: { path, upload_token: start.upload_token, doc_type: start.doc_type, name: start.name } });
}

function bucket() {
  return {
    async upload(path, file, opts = {}) {
      const r = await chunkedUpload(file, { path, mime: opts.contentType || file.type, size: file.size });
      return r.ok ? { data: { path: r.data.path, fullPath: r.data.path }, error: null } : { data: null, error: r.error };
    },
    async remove(paths) {
      const r = await request('/api/storage?op=remove', { body: { paths } });
      return r.ok ? { data: r.data.data, error: null } : { data: null, error: r.error };
    },
    async createSignedUrl(path, expires = 120) {
      const r = await request('/api/storage?op=sign', { body: { path, expires } });
      if (!r.ok) return { data: null, error: r.error };
      const { signedUrl, size, parts, mime } = r.data;
      const url = new URL(signedUrl, window.location.origin).toString();
      if (size <= 4_000_000) return { data: { signedUrl: url }, error: null };
      // big file: Vercel sends at most 4.5 MB at a time, so fetch the pieces and join them here
      try {
        const pieces = [];
        for (let n = 0; n < parts; n++) {
          const res = await fetch(`${url}&n=${n}`);
          if (!res.ok) throw new Error('Could not open this file. Please try again.');
          pieces.push(await res.arrayBuffer());
        }
        return { data: { signedUrl: URL.createObjectURL(new Blob(pieces, { type: mime })) }, error: null };
      } catch (e) {
        return { data: null, error: { message: e.message } };
      }
    },
  };
}

/* ---------------- OTP (Apply page) ---------------- */

/** Proof that this mobile was verified by OTP in this browser tab (sent along with the lead). */
export function otpState(mobile) {
  const s = sstore.get(OTP_KEY);
  return s && (!mobile || s.mobile === mobile) && s.expires > Date.now() ? s : null;
}

/** SLiQ sends the SMS; we keep only otpRef. Returns { ok, message }. */
export async function sendOtp(mobile) {
  const r = await request('/api/otp-send', { body: { mobile }, auth: false });
  if (!r.ok) return { ok: false, message: r.status === 429 ? r.error.message : 'We could not send the OTP right now.' };
  sstore.set(OTP_KEY, { mobile, otpRef: r.data.otpRef, expires: Date.now() + 10 * 60 * 1000 });
  return { ok: true, message: '' };
}

/** Checks the OTP with SLiQ. Returns { ok, error?, code? }. */
export async function verifyOtp(mobile, otp) {
  const s = sstore.get(OTP_KEY);
  if (!s || s.mobile !== mobile || !s.otpRef) return { ok: false, error: 'Please send a new OTP.', code: 'otp_expired' };
  if (s.proof) return { ok: true };
  const r = await request('/api/otp-verify', { body: { mobile, otpRef: s.otpRef, otp }, auth: false });
  if (!r.ok) return { ok: false, error: r.error.message, code: r.data && r.data.code };
  sstore.set(OTP_KEY, { mobile, otpRef: s.otpRef, proof: r.data.proof, sliqToken: r.data.sliqToken, reqId: r.data.reqId, expires: Date.now() + 25 * 60 * 1000 });
  return { ok: true };
}

/* ---------------- the client ---------------- */

export function createBackend() {
  const listeners = new Set();
  const emit = (event, s) => listeners.forEach((cb) => { try { cb(event, s); } catch { /* ignore */ } });
  const save = (s, kind = 'session') => { const v = { ...s, kind }; store.set(SESSION_KEY, v); return v; };

  const auth = {
    async getSession() { return { data: { session: session() }, error: null }; },
    async getUser() { const s = session(); return { data: { user: s ? s.user : null }, error: null }; },
    onAuthStateChange(cb) { listeners.add(cb); return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } }; },
    async signInWithPassword({ email, password }) {
      const r = await request('/api/auth', { body: { action: 'login', email, password }, auth: false });
      if (!r.ok) return { data: { user: null, session: null }, error: r.error };
      const s = save(r.data.session);
      emit('SIGNED_IN', s);
      return { data: { user: s.user, session: s }, error: null };
    },
    async signOut() { store.del(SESSION_KEY); emit('SIGNED_OUT', null); return { error: null }; },
    async resetPasswordForEmail(email, opts = {}) {
      const r = await request('/api/auth', { body: { action: 'reset', email, redirectTo: opts.redirectTo || window.location.href }, auth: false });
      return r.ok ? { data: {}, error: null } : { data: null, error: r.error };
    },
    async updateUser({ password }) {
      const r = await request('/api/auth', { body: { action: 'update_password', password } });
      if (!r.ok) return { data: { user: null }, error: r.error };
      const s = save(r.data.session);
      emit('USER_UPDATED', s);
      return { data: { user: s.user }, error: null };
    },
    /** From the "set your password" email link (#access_token=...&type=recovery). */
    async setSession({ access_token }) {
      store.set(SESSION_KEY, { access_token, refresh_token: access_token, kind: 'reset', expires_at: Math.floor(Date.now() / 1000) + 3600 });
      const r = await request('/api/auth', { body: { action: 'me' } });
      if (!r.ok) { store.del(SESSION_KEY); return { data: { session: null }, error: r.error }; }
      const s = save({ access_token, refresh_token: access_token, user: r.data.user, expires_at: Math.floor(Date.now() / 1000) + 3600 }, 'reset');
      emit('PASSWORD_RECOVERY', s);
      return { data: { session: s }, error: null };
    },
  };

  return {
    auth,
    from: (table) => new Query(table),
    async rpc(fn, args = {}) {
      const r = await request('/api/rpc', { body: { fn, args } });
      // the mobile app (site/native.js) listens for this to offer notifications for the application
      if (r.ok && fn === 'submit_lead' && args.p && args.p.mobile) {
        try { window.dispatchEvent(new CustomEvent('dk:lead', { detail: { ref: String(r.data.data), mobile: String(args.p.mobile) } })); } catch { /* old browser */ }
      }
      return r.ok ? { data: r.data.data, error: null } : { data: null, error: r.error };
    },
    functions: {
      async invoke(name, { body } = {}) {
        if (name === 'customer-upload') {
          const file = body.get('file');
          const r = await chunkedUpload(file, { upload_token: body.get('token'), doc_type: body.get('doc_type'), name: file.name, mime: file.type, size: file.size });
          if (r.ok) return { data: { ok: true }, error: null };
          const msg = r.error.message;
          return { data: null, error: { message: msg, context: { json: async () => ({ error: msg }) } } };
        }
        if (name === 'sliq-token') {
          const o = otpState(body.mobile);
          const payload = { ...body, ...(o && o.proof ? { otp_proof: o.proof, sliq_token: o.sliqToken, sliq_req_id: o.reqId } : {}) };
          const r = await request('/api/fn?name=sliq-token', { body: payload, auth: false });
          return r.ok ? { data: r.data, error: null } : { data: null, error: r.error };
        }
        return { data: null, error: { message: `Unknown function ${name}` } };
      },
    },
    storage: { from: () => bucket() },
  };
}
