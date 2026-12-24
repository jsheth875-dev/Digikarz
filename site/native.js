/**
 * DigiKarz mobile app (Android and iPhone): native features for the website when it runs inside
 * the app. On a normal browser this file does nothing.
 *
 * The app (Capacitor, see capacitor.config.json) opens https://www.digikarz.com in a full-screen
 * WebView, so the app always shows the live website and needs no update for website changes.
 * Native plugins are reached through window.Capacitor, which the app injects.
 *
 *  - splash screen and status bar
 *  - Android back button (goes back a page; on the first page it puts the app in the background)
 *  - app links: https://www.digikarz.com/... links (KYC, MF Central, emails, SMS) open inside the app
 *  - push notifications for the customer's applications (asked after they apply, not on first open)
 *  - optional fingerprint / Face ID lock
 *  - "You're offline" bar
 *  - App settings panel: open https://www.digikarz.com/#app-settings (linked from the footer in the app)
 */
const C = typeof window !== 'undefined' ? window.Capacitor : undefined;
const inApp = !!(C && C.isNativePlatform && C.isNativePlatform());

const REFS_KEY = 'dk_app_refs';         // [{ ref, mobile }] applications on this phone (max 10)
const LOCK_KEY = 'dk_app_lock';         // '1' = fingerprint / Face ID lock on
const ASKED_KEY = 'dk_app_asked';       // '1' = we already offered notifications and lock
const LOCK_AFTER_MS = 2 * 60 * 1000;    // lock again after 2 minutes in the background

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* storage off */ } };
const refs = () => { try { return JSON.parse(get(REFS_KEY) || '[]'); } catch { return []; } };
const plugin = (name) => (C.registerPlugin ? C.registerPlugin(name) : C.Plugins[name]);
const platform = () => C.getPlatform();
const BRAND = '#004C8F';

if (inApp) start().catch((e) => console.warn('DigiKarz app:', e));

async function start() {
  document.documentElement.classList.add('dk-app');
  const App = plugin('App');

  // splash screen and status bar
  const hideSplash = () => plugin('SplashScreen').hide().catch(() => {});
  if (document.readyState === 'complete') hideSplash(); else window.addEventListener('load', hideSplash, { once: true });
  setTimeout(hideSplash, 4000);
  try {
    const bar = plugin('StatusBar');
    await bar.setStyle({ style: 'LIGHT' });  // dark text on a light page
    if (platform() === 'android') { await bar.setOverlaysWebView({ overlay: false }); await bar.setBackgroundColor({ color: '#FFFFFF' }); }
  } catch { /* older phones */ }

  // Android back button
  App.addListener('backButton', ({ canGoBack }) => {
    if (closePanel()) return;
    if (canGoBack && location.pathname !== '/') history.back(); else App.minimizeApp();
  });

  // links to digikarz.com opened from outside (KYC / MF Central return, email, SMS, notification)
  App.addListener('appUrlOpen', ({ url }) => openInside(url));

  // lock when coming back after a while
  let hiddenAt = 0;
  App.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) { hiddenAt = Date.now(); return; }
    if (get(LOCK_KEY) === '1' && hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS) lock();
    hiddenAt = 0;
  });
  if (get(LOCK_KEY) === '1') lock();

  watchNetwork();
  setupPush();
  window.addEventListener('dk:lead', (e) => onNewApplication(e.detail));
  window.addEventListener('hashchange', () => { if (location.hash === '#app-settings') showSettings(); });
  if (location.hash === '#app-settings') showSettings();
}

function openInside(url) {
  try {
    const u = new URL(url);
    if (!/^(www\.)?digikarz\.com$/.test(u.hostname)) return;
    const here = location.pathname + location.search + location.hash;
    const there = u.pathname + u.search + u.hash;
    if (there !== here) location.href = `https://www.digikarz.com${there}`;
  } catch { /* bad link */ }
}

/* ---------------- push notifications ---------------- */

let pushToken = null;

async function setupPush() {
  const Push = plugin('PushNotifications');
  Push.addListener('registration', ({ value }) => { pushToken = value; sendDevice(); });
  Push.addListener('registrationError', (e) => console.warn('push registration failed', e));
  // tapping a notification opens the page it points to (for example the Track page)
  Push.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const url = notification && notification.data && notification.data.url;
    if (url) openInside(String(url));
  });
  // already allowed earlier: register again so the server has the current token
  try {
    const p = await Push.checkPermissions();
    if (p.receive === 'granted' && refs().length) await Push.register();
  } catch { /* push not set up in this build */ }
}

async function askPush() {
  const Push = plugin('PushNotifications');
  try {
    let p = await Push.checkPermissions();
    if (p.receive === 'prompt' || p.receive === 'prompt-with-rationale') p = await Push.requestPermissions();
    if (p.receive === 'granted') { await Push.register(); return true; }
  } catch { /* push not set up in this build */ }
  return false;
}

async function sendDevice() {
  const list = refs();
  if (!pushToken || !list.length) return;
  try {
    await fetch('/api/rpc', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fn: 'register_device', args: { token: pushToken, platform: platform(), refs: list } }),
    });
  } catch { /* offline: tried again next time the app opens */ }
}

async function onNewApplication({ ref, mobile } = {}) {
  if (!ref || !/^\d{10}$/.test(String(mobile))) return;
  const list = refs().filter((r) => r.ref !== ref);
  list.unshift({ ref, mobile: String(mobile) });
  set(REFS_KEY, JSON.stringify(list.slice(0, 10)));
  if (pushToken) { sendDevice(); return; }
  if (get(ASKED_KEY) === '1') return;
  set(ASKED_KEY, '1');
  // offer once, after the first application, when it is clear why
  setTimeout(() => offer(), 1200);
}

async function offer() {
  const bio = await biometry();
  const box = panel(`
    <h2>Stay updated on your application</h2>
    <p>We can send you a notification when your application moves forward: documents needed, approved, or money sent.</p>
    <button data-a="push" class="dk-primary">Turn on notifications</button>
    ${bio ? `<label class="dk-row"><input type="checkbox" data-a="lock"> Lock the app with ${bio}</label>` : ''}
    <button data-a="close" class="dk-link">Not now</button>
    <p class="dk-small">You can change this any time in App settings (link at the bottom of every page).</p>`);
  box.querySelector('[data-a="push"]').onclick = async () => {
    const lockBox = box.querySelector('[data-a="lock"]');
    if (lockBox && lockBox.checked) await turnLockOn();
    await askPush();
    closePanel();
  };
  box.querySelector('[data-a="close"]').onclick = async () => {
    const lockBox = box.querySelector('[data-a="lock"]');
    if (lockBox && lockBox.checked) await turnLockOn();
    closePanel();
  };
}

/* ---------------- fingerprint / Face ID lock ---------------- */

async function biometry() {
  try {
    const r = await plugin('BiometricAuthNative').checkBiometry();
    if (!r.isAvailable && !r.deviceIsSecure) return null;
    if (platform() === 'ios') return r.biometryType === 2 ? 'Face ID' : r.biometryType === 1 ? 'Touch ID' : 'your passcode';
    return 'fingerprint or screen lock';
  } catch { return null; }
}

async function authenticate(reason) {
  try {
    await plugin('BiometricAuthNative').internalAuthenticate({
      reason, cancelTitle: 'Cancel', allowDeviceCredential: true,
      androidTitle: 'Unlock DigiKarz', androidSubtitle: reason, androidConfirmationRequired: false,
    });
    return true;
  } catch { return false; }
}

async function turnLockOn() {
  if (await authenticate('Confirm to turn on the app lock')) { set(LOCK_KEY, '1'); return true; }
  return false;
}

let locked = false;
async function lock() {
  if (locked) return;
  locked = true;
  const cover = document.createElement('div');
  cover.className = 'dk-lock';
  cover.innerHTML = `<div class="dk-lock-in"><div class="dk-logo"><b>Digi</b><i>Karz</i></div><p>DigiKarz is locked</p><button class="dk-primary">Unlock</button></div>`;
  document.body.appendChild(cover);
  const tryUnlock = async () => {
    if (await authenticate('Unlock DigiKarz')) { cover.remove(); locked = false; }
  };
  cover.querySelector('button').onclick = tryUnlock;
  tryUnlock();
}

/* ---------------- App settings panel (#app-settings) ---------------- */

async function showSettings() {
  const Push = plugin('PushNotifications');
  let push = 'unknown';
  try { push = (await Push.checkPermissions()).receive; } catch { /* not set up */ }
  const bio = await biometry();
  const info = await plugin('App').getInfo().catch(() => ({}));
  const box = panel(`
    <h2>App settings</h2>
    <div class="dk-row dk-between"><span>Notifications</span>
      ${push === 'granted' ? '<b class="dk-on">On</b>' : '<button data-a="push" class="dk-chip">Turn on</button>'}</div>
    ${push === 'denied' ? '<p class="dk-small">Notifications are blocked. Turn them on in your phone\'s Settings → Apps → DigiKarz → Notifications.</p>' : ''}
    ${bio ? `<label class="dk-row dk-between"><span>Lock with ${bio}</span><input type="checkbox" data-a="lock" ${get(LOCK_KEY) === '1' ? 'checked' : ''}></label>` : ''}
    <div class="dk-row dk-between"><span>Applications on this phone</span><b>${refs().length}</b></div>
    <a class="dk-row" href="/track">Track an application →</a>
    <a class="dk-row" href="/privacy#data-rights">Delete my data or account →</a>
    <a class="dk-row" href="/grievance">Raise a complaint →</a>
    <button data-a="forget" class="dk-link">Remove my applications from this phone</button>
    <button data-a="close" class="dk-primary">Done</button>
    <p class="dk-small">DigiKarz app ${info.version || ''}${info.build ? ` (${info.build})` : ''}</p>`);
  const b = (a) => box.querySelector(`[data-a="${a}"]`);
  if (b('push')) b('push').onclick = async () => { await askPush(); closePanel(); showSettings(); };
  if (b('lock')) b('lock').onchange = async (e) => {
    if (e.target.checked) e.target.checked = await turnLockOn();
    else if (await authenticate('Confirm to turn off the app lock')) set(LOCK_KEY, null); else e.target.checked = true;
  };
  b('forget').onclick = async () => {
    if (pushToken) {
      fetch('/api/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fn: 'unregister_device', args: { token: pushToken } }) }).catch(() => {});
    }
    set(REFS_KEY, null); closePanel(); showSettings();
  };
  b('close').onclick = () => closePanel();
}

/* ---------------- offline bar ---------------- */

function watchNetwork() {
  const Net = plugin('Network');
  const bar = document.createElement('div');
  bar.className = 'dk-offline';
  bar.textContent = "You're offline. Check your internet connection.";
  const show = (connected) => { if (connected) bar.remove(); else document.body.appendChild(bar); };
  Net.getStatus().then((s) => show(s.connected)).catch(() => {});
  Net.addListener('networkStatusChange', (s) => show(s.connected));
}

/* ---------------- shared bottom sheet ---------------- */

let open = null;
function panel(html) {
  closePanel();
  style();
  const wrap = document.createElement('div');
  wrap.className = 'dk-sheet-bg';
  wrap.innerHTML = `<div class="dk-sheet" role="dialog" aria-modal="true">${html}</div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);
  open = wrap;
  return wrap.firstElementChild;
}
function closePanel() {
  if (!open) return false;
  open.remove(); open = null;
  if (location.hash === '#app-settings') history.replaceState(null, '', location.pathname + location.search);
  return true;
}

let styled = false;
function style() {
  if (styled) return; styled = true;
  const s = document.createElement('style');
  s.textContent = `
  .dk-sheet-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(11,31,63,.45);display:flex;align-items:flex-end;justify-content:center}
  .dk-sheet{width:100%;max-width:520px;background:#fff;border-radius:22px 22px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));font:15px/1.45 system-ui,-apple-system,Roboto,sans-serif;color:#1d1d1f;box-sizing:border-box}
  .dk-sheet h2{margin:0 0 8px;font-size:19px;color:${BRAND}}
  .dk-sheet p{margin:0 0 14px;color:#444}
  .dk-sheet .dk-small{font-size:12.5px;color:#777;margin:12px 0 0;text-align:center}
  .dk-row{display:flex;align-items:center;gap:10px;padding:12px 2px;border-bottom:1px solid #eef1f5;color:#1d1d1f;text-decoration:none}
  .dk-between{justify-content:space-between}
  .dk-on{color:#2F7D6B}
  .dk-primary{display:block;width:100%;margin-top:14px;background:${BRAND};color:#fff;border:0;border-radius:999px;padding:14px;font-size:16px;font-weight:600}
  .dk-link{display:block;width:100%;margin-top:8px;background:none;border:0;color:${BRAND};padding:10px;font-size:15px}
  .dk-chip{background:#E6F0F9;color:${BRAND};border:0;border-radius:999px;padding:7px 14px;font-weight:600}
  .dk-sheet input[type=checkbox]{width:22px;height:22px;accent-color:${BRAND}}
  .dk-lock{position:fixed;inset:0;z-index:2147483600;background:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font:16px system-ui,-apple-system,Roboto,sans-serif}
  .dk-lock-in{width:260px}.dk-lock p{color:#555;margin:14px 0 6px}
  .dk-logo{font-weight:800;font-size:30px}.dk-logo b{color:${BRAND}}.dk-logo i{font-style:normal;color:#ED232A}
  .dk-offline{position:fixed;left:0;right:0;bottom:0;z-index:2147482000;background:#A2381F;color:#fff;text-align:center;padding:10px 12px calc(10px + env(safe-area-inset-bottom));font:14px system-ui,-apple-system,Roboto,sans-serif}`;
  document.head.appendChild(s);
}
