/**
 * Small helpers shared by every /api function.
 * Files and folders that start with "_" inside /api are NOT exposed as endpoints by Vercel.
 */

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

export const fail = (status: number, error: string) => json({ ok: false, error }, status);

/** Read env var; throw a clear error if a required one is missing. */
export function env(name: string, required = true): string {
  const v = (process.env[name] || '').trim();
  if (required && !v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

/**
 * Block calls from other websites. ALLOWED_ORIGINS is a comma-separated list,
 * e.g. "https://digikarz.com,https://www.digikarz.com". Empty = allow all (local dev only).
 */
export function originAllowed(req: Request): boolean {
  const list = env('ALLOWED_ORIGINS', false).split(',').map((s) => s.trim()).filter(Boolean);
  if (!list.length) return true;
  const origin = req.headers.get('origin') || '';
  return list.includes(origin);
}

export function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
}

export async function readJson(req: Request, max = 20_000): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > max) return null; // nobody needs a bigger form than this
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/* ---------- validation ---------- */

export const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const isMobile = (v: string) => /^[6-9]\d{9}$/.test(v);
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const isPincode = (v: string) => /^[1-9]\d{5}$/.test(v);

/** Only keep known UTM keys, short values. */
export function cleanUtm(v: unknown): Record<string, string> | null {
  if (!v || typeof v !== 'object') return null;
  const out: Record<string, string> = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ref']) {
    const s = str((v as Record<string, unknown>)[k], 150);
    if (s) out[k] = s;
  }
  return Object.keys(out).length ? out : null;
}
