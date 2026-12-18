/**
 * /api/storage — customer documents, stored in Neon in pieces of up to 3 MB
 * (Vercel accepts at most 4.5 MB per request, documents can be up to 10 MB).
 *
 * POST ?op=start   { path, mime, size }                     team / partner upload (Bearer)
 *      ?op=start   { upload_token, doc_type, name, mime, size }   customer upload link (no sign-in)
 * POST ?op=part&path=..&n=..   raw bytes of piece n (same sign-in or ?upload_token=..)
 * POST ?op=finish  { path, upload_token? }                 checks the pieces; customer upload also files the document
 * POST ?op=remove  { paths }                               team
 * POST ?op=sign    { path, expires }                       team: a link that works for `expires` seconds
 * GET  ?op=get&path=..&exp=..&sig=..[&n=..]                the file (or one piece of a big file)
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { env, fail, json, originAllowed, readJson, str } from './_lib/http.js';
import { db, one, q } from './_lib/db.js';
import { currentMember, type Who } from './_lib/session.js';
import { notify } from './_lib/hooks.js';

const PART = 3 * 1024 * 1024;
const MAX = 10 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const DOC_TYPES = /^[a-z_]{2,30}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const key = () => env('SESSION_SECRET', false) || createHash('sha256').update(`dk-files|${env('DATABASE_URL')}`).digest('hex');
const sign = (s: string) => createHmac('sha256', key()).update(s).digest('base64url');
const cleanName = (n: string) => n.replace(/[^A-Za-z0-9._ -]/g, '').trim().replace(/\s+/g, '_').slice(-80) || 'document';

/** May this person write files for this lead? */
async function canWrite(who: Who | null, leadId: string): Promise<boolean> {
  if (!who || who.via !== 'session' || !UUID.test(leadId)) return false;
  const l = await one<{ assigned_to: string | null; partner_id: string | null }>('select assigned_to, partner_id from leads where id = $1', [leadId]);
  if (!l) return false;
  if (who.role === 'admin' || who.role === 'manager') return true;
  if (who.role === 'agent') return l.assigned_to === who.id;
  return who.role === 'partner' && !!who.partner_id && l.partner_id === who.partner_id;
}
/** Team members who may open this lead's files (partners and customers cannot). */
async function canRead(who: Who | null, leadId: string): Promise<boolean> {
  return !!who && who.role !== 'partner' && (await canWrite(who, leadId));
}
async function linkLead(token: string): Promise<{ id: string; name: string } | null> {
  if (!/^[\w-]{20,80}$/.test(token)) return null;
  return one(`select l.id, l.name from upload_links u join leads l on l.id = u.lead_id
              where u.token = $1 and u.revoked_at is null and u.expires_at > now() and l.erased_at is null`, [token]);
}

export async function POST(req: Request): Promise<Response> {
  if (!originAllowed(req)) return fail(403, 'Not allowed.');
  const url = new URL(req.url);
  const op = url.searchParams.get('op');
  try {
    const who = await currentMember(req);

    if (op === 'part') {
      const path = url.searchParams.get('path') || '';
      const n = Number(url.searchParams.get('n'));
      const f = await one<{ size_bytes: number; parts: number; complete: boolean }>('select size_bytes, parts, complete from stored_files where path = $1', [path]);
      if (!f || f.complete || !(n >= 0 && n < f.parts)) return fail(400, 'Upload failed. Please try again.');
      const leadId = path.split('/')[0];
      const token = url.searchParams.get('upload_token') || '';
      const ok = token ? (await linkLead(token))?.id === leadId : await canWrite(who, leadId);
      if (!ok) return fail(403, 'You are not allowed to upload documents for this lead.');
      const buf = Buffer.from(await req.arrayBuffer());
      const expected = n < f.parts - 1 ? PART : f.size_bytes - PART * (f.parts - 1);
      if (buf.length !== expected) return fail(400, 'Upload failed. Please try again.');
      await q('insert into stored_file_parts (path, part, data) values ($1, $2, $3) on conflict (path, part) do update set data = excluded.data', [path, n, buf]);
      return json({ ok: true });
    }

    const b = (await readJson(req)) || {};
    if (op === 'start') {
      const mime = str(b.mime, 60), size = Number(b.size);
      if (!TYPES.includes(mime)) return fail(400, 'Only PDF, JPG, PNG or WEBP files.');
      if (!(size >= 1 && size <= MAX)) return fail(400, 'Files must be 10 MB or smaller.');
      let path = str(b.path, 300);
      const token = str(b.upload_token, 80);
      if (token) {
        const lead = await linkLead(token);
        if (!lead) return fail(403, 'This upload link has expired or was switched off. Ask DigiKarz for a new link.');
        if ((await one<{ n: number }>(`select count(*)::int as n from stored_files where path like $1 and created_at > now() - interval '1 hour'`, [`${lead.id}/%`]))!.n >= 40)
          return fail(429, 'Too many uploads. Please try again later.');
        path = `${lead.id}/${randomBytes(8).toString('hex')}-${cleanName(str(b.name, 200))}`;
      } else {
        if (!/^[0-9a-f-]{36}\/[\w.\- ]{1,200}$/i.test(path)) return fail(400, 'Bad file name.');
        if (!(await canWrite(who, path.split('/')[0]))) return fail(403, 'You are not allowed to upload documents for this lead.');
        if (await one('select 1 from stored_files where path = $1', [path])) return fail(409, 'The resource already exists');
      }
      const parts = Math.ceil(size / PART);
      await q('insert into stored_files (path, mime, size_bytes, parts) values ($1, $2, $3, $4)', [path, mime, size, parts]);
      return json({ ok: true, path, parts, part_size: PART });
    }

    if (op === 'finish') {
      const path = str(b.path, 300);
      const f = await one<{ size_bytes: number; parts: number; mime: string }>('select size_bytes, parts, mime from stored_files where path = $1 and not complete', [path]);
      if (!f) return fail(400, 'Upload failed. Please try again.');
      const leadId = path.split('/')[0];
      const token = str(b.upload_token, 80);
      const lead = token ? await linkLead(token) : null;
      if (token ? lead?.id !== leadId : !(await canWrite(who, leadId))) return fail(403, 'You are not allowed to upload documents for this lead.');
      const got = await one<{ n: number; bytes: number }>('select count(*)::int as n, coalesce(sum(length(data)), 0)::bigint as bytes from stored_file_parts where path = $1', [path]);
      if (got!.n !== f.parts || Number(got!.bytes) !== Number(f.size_bytes)) return fail(400, 'Upload failed. Please try again.');
      // a PDF / image really is one (first bytes), so nobody can upload something else under a PDF name
      const head = (await one<{ data: Buffer }>('select substring(data from 1 for 16) as data from stored_file_parts where path = $1 and part = 0', [path]))!.data;
      const magic = head.subarray(0, 4).toString('hex');
      const real = magic === '25504446' ? 'application/pdf' : magic.startsWith('ffd8ff') ? 'image/jpeg' : magic === '89504e47' ? 'image/png'
        : head.subarray(0, 4).toString() === 'RIFF' && head.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : '';
      if (real !== f.mime) { await q('delete from stored_files where path = $1', [path]); return fail(400, 'This file is damaged or is not really a PDF, JPG, PNG or WEBP.'); }
      await q('update stored_files set complete = true where path = $1', [path]);

      if (token && lead) {
        // customer upload: file the document straight away
        const docType = str(b.doc_type, 30);
        if (!DOC_TYPES.test(docType)) return fail(400, 'Choose which document this is.');
        const client = await db().connect();
        try {
          await client.query('begin');
          await client.query(
            `insert into lead_documents (lead_id, doc_type, file_name, storage_path, mime, size_bytes, uploaded_via, uploaded_by) values ($1,$2,$3,$4,$5,$6,'customer',$7)`,
            [lead.id, docType, str(b.name, 200) || 'document', path, f.mime, f.size_bytes, 'Customer']);
          await client.query('update upload_links set used_count = used_count + 1 where token = $1', [token]);
          await client.query('insert into lead_activity (lead_id, kind, text, actor) values ($1, $2, $3, $4)', [lead.id, 'update', `Customer uploaded a document: ${docType}`, 'Customer']);
          const l = (await client.query('select name, ref, assigned_to from leads where id = $1', [lead.id])).rows[0];
          await notify({ client }, { user_id: l.assigned_to, kind: 'document', title: `New document: ${l.name || l.ref}`, body: `${docType} · from customer`, lead_id: lead.id });
          await client.query('commit');
        } catch (e) { await client.query('rollback').catch(() => {}); throw e; } finally { client.release(); }
      }
      return json({ ok: true, path });
    }

    if (op === 'remove') {
      const paths = Array.isArray(b.paths) ? b.paths.map((p) => str(p, 300)).filter(Boolean).slice(0, 50) : [];
      for (const p of paths) if (!(await canRead(who, p.split('/')[0]))) return fail(403, 'You are not allowed to delete this file.');
      if (paths.length) await q('delete from stored_files where path = any($1::text[])', [paths]);
      return json({ ok: true, data: paths.map((name) => ({ name })) });
    }

    if (op === 'sign') {
      const path = str(b.path, 300);
      if (!(await canRead(who, path.split('/')[0]))) return fail(403, 'You are not allowed to open this file.');
      const f = await one<{ size_bytes: number; parts: number; mime: string }>('select size_bytes, parts, mime from stored_files where path = $1 and complete', [path]);
      if (!f) return fail(404, 'Object not found');
      const exp = Math.floor(Date.now() / 1000) + Math.max(30, Math.min(3600, Number(b.expires) || 120));
      const sig = sign(`${path}|${exp}`);
      const signedUrl = `/api/storage?op=get&path=${encodeURIComponent(path)}&exp=${exp}&sig=${sig}`;
      return json({ ok: true, signedUrl, size: Number(f.size_bytes), parts: f.parts, mime: f.mime });
    }
    return fail(400, 'Invalid request.');
  } catch (e) {
    console.error('storage error', op, e);
    return fail(500, 'Upload failed. Please try again.');
  }
}

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.searchParams.get('path') || '';
  const exp = Number(url.searchParams.get('exp'));
  const sig = url.searchParams.get('sig') || '';
  const a = Buffer.from(sig), b = Buffer.from(sign(`${path}|${exp}`));
  if (!(exp > Date.now() / 1000) || a.length !== b.length || !timingSafeEqual(a, b)) return new Response('This link has expired.', { status: 403 });
  const f = await one<{ size_bytes: number; parts: number; mime: string }>('select size_bytes, parts, mime from stored_files where path = $1 and complete', [path]);
  if (!f) return new Response('Not found', { status: 404 });
  const n = url.searchParams.get('n');
  const headers: Record<string, string> = { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' };
  if (n !== null) {
    const p = await one<{ data: Buffer }>('select data from stored_file_parts where path = $1 and part = $2', [path, Number(n)]);
    if (!p) return new Response('Not found', { status: 404 });
    return new Response(new Uint8Array(p.data), { headers: { ...headers, 'content-type': 'application/octet-stream' } });
  }
  if (Number(f.size_bytes) > 4_000_000) return new Response('Too big for one download; open it from the admin portal.', { status: 413 });
  const parts = await q<{ data: Buffer }>('select data from stored_file_parts where path = $1 order by part', [path]);
  const name = path.split('/').pop()!.replace(/^[0-9a-f]+-/, '');
  return new Response(new Uint8Array(Buffer.concat(parts.map((p) => p.data))), {
    headers: { ...headers, 'content-type': f.mime, 'content-disposition': `inline; filename="${name.replace(/"/g, '')}"` },
  });
}
