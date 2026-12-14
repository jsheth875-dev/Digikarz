/**
 * SLiQ Journey SDK wrapper (loan against shares / mutual funds).
 * Behaviour below is taken from SLiQ's actual las.js (UAT, checked Dec 2026), not only the PDF:
 *  - launch({ token | otpRef, mobile, environment, reqId, sourceName, allowedJourneys,
 *             branding, brandingLogo, onClose })
 *  - environment: 'dev' | 'uat' | 'prod'. If omitted, las.js picks it from its own URL.
 *  - branding: false hides SLiQ branding; brandingLogo (image URL) shows YOUR logo instead.
 *  - After an external redirect (MF Central / KYC / smallcase) the customer comes back to this site
 *    with ?result=… or ?page=…; las.js resumes the journey by itself IF the script is loaded.
 */
declare global {
  interface Window {
    SliqSDK?: new (opts: { elementId: string }) => SliqInstance;
    closeSliqSdk?: (() => void) & { _isSliqWrapper?: boolean };
  }
}
type SliqInstance = { init: () => Promise<unknown>; launch: (cfg: Record<string, unknown>) => Promise<void> };

const SDK_URL = import.meta.env.VITE_SLIQ_SDK_URL || 'https://uat-las.sliqfin.com/sdk/las.js';
const ENVIRONMENT = import.meta.env.VITE_SLIQ_ENV || ''; // empty = let las.js decide from its URL
const SOURCE_NAME = import.meta.env.VITE_SLIQ_SOURCE_NAME || 'DigiKarz';
const JOURNEYS = import.meta.env.VITE_SLIQ_JOURNEYS || 'LAMF,LAS';
const BRAND_LOGO = import.meta.env.VITE_SLIQ_BRANDING_LOGO || '';
const CONTAINER_ID = 'sliq-container';
const RETURN_KEY = 'dk_sliq_returned';

let ready: Promise<SliqInstance> | null = null;

function loadScript(): Promise<void> {
  if (window.SliqSDK) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SDK_URL; s.async = true;
    s.onload = () => (window.SliqSDK ? resolve() : reject(new Error('SDK loaded but SliqSDK is missing')));
    s.onerror = () => reject(new Error('Could not load the SDK script'));
    document.head.appendChild(s);
  });
}

/** Load + init in the background (on the securities pages) so launch is quick. las.js is a large Flutter app. */
export function preloadSliq(): Promise<SliqInstance> {
  if (!ready) {
    ready = loadScript()
      .then(async () => {
        const sdk = new window.SliqSDK!({ elementId: CONTAINER_ID }); // las.js creates the full-screen container
        await sdk.init();
        return sdk;
      })
      .catch((e) => { ready = null; throw e; });
  }
  return ready;
}

/**
 * Call once at app start. Handles the customer returning from MF Central / KYC redirects:
 * loads las.js so it can resume, and makes sure closing afterwards lands on our "welcome back" screen.
 */
export function setupSliqResume(): void {
  const q = window.location.search;
  if (q.includes('result=') || q.includes('page=')) {
    if (!window.closeSliqSdk) {
      window.closeSliqSdk = () => {
        document.documentElement.style.overflow = '';
        try { sessionStorage.setItem(RETURN_KEY, '1'); } catch {}
        window.location.hash = 'apply-securities';
      };
    }
    loadScript().catch(() => {}); // las.js auto-resumes from its own saved session
  }
}

/** True once, if the customer just closed a resumed journey (used by the Apply page). */
export function consumeSliqReturn(): boolean {
  try { const v = sessionStorage.getItem(RETURN_KEY) === '1'; sessionStorage.removeItem(RETURN_KEY); return v; } catch { return false; }
}

/**
 * Open the full-screen journey. Pass `token` (UAT bypass) or `otpRef` (production: SLiQ has sent
 * an OTP and the SDK asks for it). `onClose` runs when the customer finishes or exits.
 */
export async function launchSliq(
  opts: { token?: string; otpRef?: string; reqId?: string; mobile10: string },
  onClose: () => void,
): Promise<void> {
  const sdk = await preloadSliq();
  document.documentElement.style.overflow = 'hidden'; // stop the page behind from scrolling
  const close = () => { document.documentElement.style.overflow = ''; onClose(); };
  await sdk.launch({
    token: opts.token || '',
    otpRef: opts.otpRef || '',
    mobile: `+91${opts.mobile10}`, // token's own "mobile" claim uses this format
    ...(ENVIRONMENT ? { environment: ENVIRONMENT } : {}),
    reqId: opts.reqId || '',
    sourceName: SOURCE_NAME,
    allowedJourneys: JOURNEYS,
    branding: false, // hide SLiQ branding
    brandingLogo: BRAND_LOGO, // your logo URL, e.g. https://digikarz.com/brand/logo.png
    onClose: close,
  });
  // las.js swallows launch errors and just hides the container; detect that.
  const el = document.getElementById(CONTAINER_ID);
  if (!el || el.style.display === 'none') {
    document.documentElement.style.overflow = '';
    throw new Error('Journey failed to open');
  }
}
