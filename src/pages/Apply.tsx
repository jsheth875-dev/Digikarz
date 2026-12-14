import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Loader2, PhoneCall, ShieldCheck } from 'lucide-react';
import { Btn, Notice } from '../components/ui';
import * as api from '../lib/api';
import { consumeSliqReturn, launchSliq, preloadSliq } from '../lib/sliq';
import { prefill } from '../lib/prefill';

/**
 * Application page.
 * - Loan against shares / mutual funds: save lead -> get token from our backend -> open the
 *   full-screen partner journey (KYC, pledge, offer and agreement happen inside it).
 * - Everything else (personal, business, insurance, cards): short callback form, saved as a lead.
 */

type Product = 'personal' | 'business' | 'securities' | 'cards';
type Pledge = 'mf' | 'shares' | 'insurance';
type Done = null | 'lead' | 'journey' | 'fallback';

const PRODUCTS: [Product, string][] = [
  ['personal', 'Personal Loan'],
  ['business', 'Business Loan'],
  ['securities', 'Loan Against Shares / Mutual Funds / Insurance'],
  ['cards', 'Credit Card'],
];
const PLEDGES: [Pledge, string][] = [['mf', 'Mutual funds'], ['shares', 'Shares'], ['insurance', 'Insurance policy']];

function Field({ id, label, error, children, hint }: { id: string; label: string; error?: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-[13px] text-charcoal/55">{hint}</p>}
      {error && <p className="err" id={`${id}-err`}><AlertCircle className="mr-1 inline size-3.5" />{error}</p>}
    </div>
  );
}

function Check({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; error?: boolean }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-2xl p-4 text-[14px] leading-relaxed ring-1 ${error ? 'ring-rose-400' : 'ring-charcoal/10'}`}>
      <input type="checkbox" className="mt-1 size-4 flex-none accent-[#0B1F3F]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export default function Apply({ initialProduct = 'personal' }: { initialProduct?: string }) {
  const [product, setProduct] = useState<Product>((PRODUCTS.some(([p]) => p === initialProduct) ? initialProduct : 'personal') as Product);
  const [pledge, setPledge] = useState<Pledge>('mf');
  const [f, setF] = useState(() => {
    const v = { name: prefill.name || '', mobile: prefill.mobile || '', email: '', pincode: '', amount: '', bizName: '', website: '' };
    prefill.name = undefined; prefill.mobile = undefined;
    return v;
  });
  const [consentContact, setConsentContact] = useState(false);
  const [consentShare, setConsentShare] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done>(() => (consumeSliqReturn() ? 'journey' : null));

  const viaPartner = product === 'securities' && pledge !== 'insurance';

  // Start loading the partner journey in the background so it opens instantly.
  useEffect(() => { if (viaPartner) preloadSliq().catch(() => {}); }, [viaPartner]);

  const set = (k: keyof typeof f, t?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: t ? t(e.target.value) : e.target.value });
  const digits = (n: number) => (v: string) => v.replace(/\D/g, '').slice(0, n);
  const money = (v: string) => (v.replace(/\D/g, '') ? Number(v.replace(/\D/g, '').slice(0, 10)).toLocaleString('en-IN') : '');

  const e: Record<string, string> = {};
  if (f.name.trim().length < 3) e.name = 'Enter your full name as on PAN.';
  if (!/^[6-9]\d{9}$/.test(f.mobile)) e.mobile = 'Enter a valid 10-digit mobile number.';
  if (!viaPartner) {
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address.';
    if (f.pincode && !/^[1-9]\d{5}$/.test(f.pincode)) e.pincode = 'Enter a 6-digit PIN code.';
    if (product === 'business' && f.bizName.trim().length < 2) e.bizName = 'Enter the business name.';
  }
  if (!consentContact) e.consentContact = 'required';
  if (viaPartner && !consentShare) e.consentShare = 'required';
  const show = (k: string) => (tried ? e[k] : undefined);
  const a = (k: string) => ({ 'aria-invalid': !!show(k), 'aria-describedby': show(k) ? `${k}-err` : undefined });

  async function startJourney() {
    const r = await api.startSecuritiesJourney({
      name: f.name.trim(), mobile: f.mobile, amount: f.amount, pledge_type: pledge,
      consent_contact: consentContact, consent_share: consentShare, website: f.website,
    });
    if (!r.ok) {
      if (r.error === 'partner_unavailable') { setDone('fallback'); return; } // lead saved, team will call
      setError(r.error); return;
    }
    try {
      await launchSliq({ token: r.token, otpRef: r.otpRef, reqId: r.reqId, mobile10: f.mobile }, () => setDone('journey'));
    } catch {
      setDone('fallback'); // script blocked / failed to load: lead is saved already
    }
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setTried(true); setError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (viaPartner) { await startJourney(); return; }
      const r = await api.submitLead({
        product: product === 'securities' ? 'insurance' : product,
        name: f.name.trim(), mobile: f.mobile, email: f.email.trim(), pincode: f.pincode, amount: f.amount,
        business_name: product === 'business' ? f.bizName.trim() : undefined,
        pledge_type: product === 'securities' ? pledge : undefined,
        consent_contact: consentContact, consent_share: consentShare, website: f.website,
      });
      if (r.ok) setDone('lead'); else setError(r.error);
    } finally {
      setBusy(false);
    }
  }

  const doneView = done && (
    <div className="grid gap-6">
      <span className={`grid size-14 place-items-center rounded-2xl ${done === 'fallback' ? 'bg-sand' : 'bg-ice'}`}>
        {done === 'fallback' ? <PhoneCall className="size-7 text-gold-dark" /> : <CheckCircle2 className="size-7 text-navy" />}
      </span>
      {done === 'lead' && (<>
        <h2 className="text-[clamp(22px,2.4vw,28px)] font-semibold">Thank you, {f.name.split(' ')[0]}. We’ve got your request.</h2>
        <p className="text-charcoal/70">Our team will call you on +91 {f.mobile} to take this forward. No fee is charged for this call.</p>
      </>)}
      {done === 'journey' && (<>
        <h2 className="text-[clamp(22px,2.4vw,28px)] font-semibold">Welcome back{f.name ? `, ${f.name.split(' ')[0]}` : ''}.</h2>
        <p className="text-charcoal/70">If you finished your application, the lender will update you by SMS and email. If you stepped out midway, you can pick up again any time.</p>
        <div>{f.name && f.mobile ? <Btn onClick={async () => { setBusy(true); setDone(null); try { await startJourney(); } finally { setBusy(false); } }} disabled={busy}>Continue my application</Btn> : <Btn onClick={() => setDone(null)}>Continue my application</Btn>}</div>
      </>)}
      {done === 'fallback' && (<>
        <h2 className="text-[clamp(22px,2.4vw,28px)] font-semibold">We’ve saved your details.</h2>
        <p className="text-charcoal/70">We couldn’t open the online application just now. Our team will call you on +91 {f.mobile} shortly to help you finish it.</p>
      </>)}
      <div className="flex flex-wrap gap-3"><Btn to="home" icon={false} variant="ghost">Back to home</Btn></div>
    </div>
  );

  return (
    <section className="relative pt-28 pb-14">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_40%_at_80%_0%,#EAF0F9,transparent_70%)]" aria-hidden />
      <div className="wrap relative max-w-3xl">
        <p className="inline-flex items-center gap-3 text-sm font-semibold text-gold-dark"><span className="h-px w-8 bg-gold" />Apply online</p>
        <h1 className="mt-4 text-[clamp(26px,3vw,36px)] font-semibold">{viaPartner ? 'Get a loan against your investments.' : 'Tell us what you need.'}</h1>
        <p className="mt-3 text-charcoal/70">
          {viaPartner
            ? 'Keep your investments and borrow against them. The full application, KYC and offer happen online in a few minutes.'
            : 'Share a few details and our team will call you with options from our lending partners.'}
        </p>

        <div className="mt-8 overflow-hidden rounded-[32px] bg-white p-6 shadow-lift md:p-10">
          <AnimatePresence mode="wait">
            <motion.div key={done ? 'done' : 'form'} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .3 }}>
              {done ? doneView : (
                <form noValidate className="grid gap-6" onSubmit={onSubmit}>
                  <fieldset><legend className="label">What do you need?</legend>
                    <div className="grid gap-3 sm:grid-cols-2">{PRODUCTS.map(([v, l]) => (
                      <label key={v} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold ring-1 ${product === v ? 'bg-ice text-navy ring-sapphire' : 'bg-ivory ring-charcoal/10'}`}>
                        <input type="radio" name="product" className="accent-[#0B1F3F]" checked={product === v} onChange={() => setProduct(v)} />{l}
                      </label>))}
                    </div>
                  </fieldset>

                  {product === 'securities' && (
                    <fieldset><legend className="label">What do you want to borrow against?</legend>
                      <div className="flex flex-wrap gap-2">{PLEDGES.map(([v, l]) => (
                        <label key={v} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[14px] font-semibold ring-1 ${pledge === v ? 'bg-navy text-ivory ring-navy' : 'bg-ivory ring-charcoal/10'}`}>
                          <input type="radio" name="pledge" className="sr-only" checked={pledge === v} onChange={() => setPledge(v)} />{l}
                        </label>))}
                      </div>
                    </fieldset>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2"><Field id="name" label="Full name (as on PAN)" error={show('name')}><input id="name" className="field" autoComplete="name" value={f.name} onChange={set('name')} {...a('name')} /></Field></div>
                    <Field id="mobile" label="Mobile number" error={show('mobile')}>
                      <div className="flex gap-2"><span className="field !w-auto flex items-center font-semibold text-charcoal/60">+91</span><input id="mobile" className="field" inputMode="numeric" autoComplete="tel-national" value={f.mobile} onChange={set('mobile', digits(10))} {...a('mobile')} /></div>
                    </Field>
                    <Field id="amount" label="How much do you need? (optional)"><input id="amount" className="field" inputMode="numeric" placeholder="₹" value={f.amount} onChange={set('amount', money)} /></Field>
                    {!viaPartner && (<>
                      <Field id="email" label="Email (optional)" error={show('email')}><input id="email" type="email" className="field" autoComplete="email" value={f.email} onChange={set('email')} {...a('email')} /></Field>
                      <Field id="pincode" label="PIN code (optional)" error={show('pincode')}><input id="pincode" className="field" inputMode="numeric" autoComplete="postal-code" value={f.pincode} onChange={set('pincode', digits(6))} {...a('pincode')} /></Field>
                    </>)}
                    {product === 'business' && <div className="sm:col-span-2"><Field id="bizName" label="Business name" error={show('bizName')}><input id="bizName" className="field" autoComplete="organization" value={f.bizName} onChange={set('bizName')} {...a('bizName')} /></Field></div>}
                  </div>

                  {/* Honeypot: hidden from people, bots fill it in. */}
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" value={f.website} onChange={set('website')} />

                  <div className="grid gap-3">
                    <Check checked={consentContact} onChange={setConsentContact} error={!!show('consentContact')}>
                      I agree that DigiKarz may contact me by call, SMS, WhatsApp or email about this request, even if my number is on the DND list. I accept the <a href="#terms" className="font-semibold underline">Terms</a> and <a href="#privacy" className="font-semibold underline">Privacy Policy</a>.
                    </Check>
                    {viaPartner && (
                      <Check checked={consentShare} onChange={setConsentShare} error={!!show('consentShare')}>
                        I agree to share my details with DigiKarz’s lending partners to check my eligibility and process my loan, including fetching my investment holdings with my OTP consent.
                      </Check>
                    )}
                    {(show('consentContact') || show('consentShare')) && <p className="err"><AlertCircle className="mr-1 inline size-3.5" />Please tick the box{viaPartner ? 'es' : ''} to continue.</p>}
                  </div>

                  {error && <Notice tone="rose">{error}</Notice>}

                  <div className="flex flex-wrap items-center gap-4 border-t hairline pt-6">
                    <Btn type="submit" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : viaPartner ? 'Continue' : 'Request a call back'}</Btn>
                    <p className="inline-flex items-center gap-2 text-[13px] text-charcoal/55"><ShieldCheck className="size-4" />Your details are sent securely.</p>
                  </div>
                </form>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
