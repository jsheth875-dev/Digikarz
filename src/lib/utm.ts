/** Remember where the visitor came from (ads, partners) for the whole visit, so every lead carries it. */
const KEY = 'dk_utm';
const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ref'];

export function captureUtm(): void {
  try {
    const q = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    KEYS.forEach((k) => { const v = q.get(k); if (v) found[k] = v.slice(0, 150); });
    if (Object.keys(found).length) sessionStorage.setItem(KEY, JSON.stringify(found));
  } catch { /* storage blocked: ignore */ }
}

export function getUtm(): Record<string, string> | null {
  try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; }
}
