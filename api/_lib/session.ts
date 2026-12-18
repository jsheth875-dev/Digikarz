/**
 * Sign-in for the admin portal and the partner portal (team table).
 * Passwords: scrypt hashes in team.password_hash. Sessions: HMAC-signed tokens (7 days),
 * sent by the browser as "Authorization: Bearer <token>".
 * Key: SESSION_SECRET, or (if not set) derived from DATABASE_URL, so it works without extra setup.
 */
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { env } from './http.js';
import { one } from './db.js';

export type Member = {
  id: string; name: string; email: string; phone: string | null;
  role: 'admin' | 'manager' | 'agent' | 'partner'; active: boolean; partner_id: string | null;
  password_hash: string | null; reset_hash: string | null;
};

const SESSION_SECONDS = 7 * 24 * 3600;
export const RESET_SECONDS = 60 * 60;

const key = () => env('SESSION_SECRET', false) || createHash('sha256').update(`dk-session|${env('DATABASE_URL')}`).digest('hex');
const sign = (s: string) => createHmac('sha256', key()).update(s).digest('base64url');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

/** Short fingerprint of the password, so changing it signs out every old session. */
const pv = (m: Pick<Member, 'password_hash'>) => sha(m.password_hash || 'none').slice(0, 12);

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  const h = scryptSync(pw, salt, 32);
  return `scrypt$${salt.toString('base64url')}$${h.toString('base64url')}`;
}
export function checkPassword(pw: string, stored: string | null): boolean {
  if (!stored) return false;
  const [kind, salt, h] = stored.split('$');
  if (kind !== 'scrypt' || !salt || !h) return false;
  const a = scryptSync(pw, Buffer.from(salt, 'base64url'), 32);
  const b = Buffer.from(h, 'base64url');
  return a.length === b.length && timingSafeEqual(a, b);
}

type Claims = { u: string; e: number; k: 's' | 'r'; v: string };
function makeToken(c: Claims): string {
  const p = Buffer.from(JSON.stringify(c)).toString('base64url');
  return `${p}.${sign(p)}`;
}
function readToken(t: string): Claims | null {
  if (!t || t.length > 600) return null;
  const [p, s] = t.split('.');
  if (!p || !s) return null;
  const a = Buffer.from(s), b = Buffer.from(sign(p));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const c = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')) as Claims;
    return c.e > Date.now() / 1000 ? c : null;
  } catch { return null; }
}

export function sessionToken(m: Member): { token: string; expires_at: number } {
  const e = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  return { token: makeToken({ u: m.id, e, k: 's', v: pv(m) }), expires_at: e };
}

/** One-hour link token for "set / reset your password"; valid once (team.reset_hash). */
export function resetToken(m: Member, nonce: string): string {
  return makeToken({ u: m.id, e: Math.floor(Date.now() / 1000) + RESET_SECONDS, k: 'r', v: sha(nonce).slice(0, 16) });
}
export const nonceHash = (nonce: string) => sha(nonce).slice(0, 16);

export type Who = Member & { via: 'session' | 'reset' };

/** The signed-in team member for this request, or null. */
export async function currentMember(req: Request): Promise<Who | null> {
  const h = req.headers.get('authorization') || '';
  const c = readToken(h.startsWith('Bearer ') ? h.slice(7).trim() : '');
  if (!c) return null;
  const m = await one<Member>('select id, name, email, phone, role, active, partner_id, password_hash, reset_hash from team where id = $1', [c.u]);
  if (!m || !m.active) return null;
  if (c.k === 's' && c.v === pv(m)) return { ...m, via: 'session' };
  if (c.k === 'r' && m.reset_hash && c.v === m.reset_hash) return { ...m, via: 'reset' };
  return null;
}

export const publicMember = (m: Member) => ({ id: m.id, email: m.email });
