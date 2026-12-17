import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, Loader2, Upload, FileCheck2, Trash2, AlertCircle, CircleDot, Lock } from 'lucide-react';
import { Btn, Notice, PlaceholderTag } from '../components/ui';
import * as api from '../lib/api';
import { inr, num, principalFor } from '../lib/finance';
import { Link } from '../lib/router';
import { prefill } from '../lib/prefill';
import { consumeSliqReturn, launchSliq, preloadSliq } from '../lib/sliq';

const stepsFor = (las: boolean) => ['Verify your mobile', 'About you', 'Your work', las ? 'Investments to pledge' : 'Your income', 'Permissions and KYC', 'Upload documents', 'Your estimate', 'Loan offers', 'Lender and loan terms', 'Submit', 'Track status'];

type D = Record<string, string>;
const initial: D = { product: 'personal', mobile: '', otp: '', name: '', dob: '', pan: '', email: '', pincode: '', empType: 'salaried', employer: '', experience: '', bizName: '', constitution: '', vintage: '', gstin: '', income: '', existing: '', amount: '', purpose: '' };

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

function Pending({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 rounded-2xl bg-sand p-5 ring-1 ring-gold/30">
      <Lock className="mt-0.5 size-5 flex-none text-gold-dark" aria-hidden />
      <div><p className="font-semibold text-[#5E4A26]">{title}</p><p className="mt-1 text-[14px] leading-relaxed text-[#5E4A26]/85">{children}</p></div>
    </div>
  );
}

export default function Apply({ initialProduct = 'personal' }: { initialProduct?: string }) {
  const [returned] = useState(consumeSliqReturn);
  const [step, setStep] = useState(returned ? 10 : 0);
  const [dir, setDir] = useState(1);
  const [d, setD] = useState<D>(() => { const v = { ...initial, product: initialProduct, name: prefill.name || '', mobile: prefill.mobile || '' }; prefill.name = undefined; prefill.mobile = undefined; return v; });
  const [pledge, setPledge] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Record<number, string>>({});
  const [otpSent, setOtpSent] = useState(false);
  // [backend] OTP: otp_ref from SLiQ, then the verified result (proof + SLiQ token)
  const [otpRef, setOtpRef] = useState('');
  const [otpErr, setOtpErr] = useState('');
  const [verified, setVerified] = useState<null | (api.OtpVerified & { mobile: string })>(null);
  const [consent, setConsent] = useState({ share: false, bureau: false, terms: false, comms: false });
  const [kycMethod, setKycMethod] = useState('');
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [declare, setDeclare] = useState(false);
  const [submitted, setSubmitted] = useState<null | { ref: string }>(returned ? { ref: '' } : null);

  const set = (k: string, transform?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setD({ ...d, [k]: transform ? transform(e.target.value) : e.target.value });
  const money = (v: string) => (v.replace(/\D/g, '') ? Number(v.replace(/\D/g, '')).toLocaleString('en-IN') : '');
  const biz = d.product === 'business';
  const las = d.product === 'securities';
  const STEPS = stepsFor(las);
  // [backend] Shares / mutual funds continue on the partner (SLiQ) journey after step 5.
  const viaPartner = las && (pledge.includes('Shares') || pledge.includes('Mutual funds'));
  useEffect(() => { if (viaPartner) preloadSliq().catch(() => {}); }, [viaPartner]);

  const docList = las
    ? [['pan', 'PAN card'], ['id', 'ID and address proof'], ['hold', 'Holding statement (demat, mutual fund or policy)'], ['bank', 'Bank statement or cancelled cheque']]
    : biz
    ? [['kyc', 'ID and address proof of the owner(s)'], ['pan', 'Business PAN'], ['reg', 'Business registration or GST certificate'], ['bank', 'Bank statements (last 12 months)'], ['fin', 'Income tax returns or financial statements']]
    : [['id', 'ID proof'], ['pan', 'PAN card'], ['addr', 'Address proof'], ['income', 'Salary slips or income proof'], ['bank', 'Bank statements (last 6 months)']];

  const errors = (s: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (s === 0) { if (!/^[6-9]\d{9}$/.test(d.mobile)) e.mobile = 'Enter a valid 10-digit mobile number.'; if (otpSent && !/^\d{6}$/.test(d.otp)) e.otp = 'Enter the 6-digit OTP.'; }
    if (s === 1) {
      if (d.name.trim().length < 3) e.name = 'Enter your full name as on PAN.';
      if (!d.dob) e.dob = 'Enter your date of birth.';
      else { const age = (Date.now() - new Date(d.dob).getTime()) / 3.15576e10; if (age < 18) e.dob = 'You must be at least 18.'; }
      if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(d.pan)) e.pan = 'Enter a valid PAN, like ABCDE1234F.';
      if (!/^\S+@\S+\.\S+$/.test(d.email)) e.email = 'Enter a valid email address.';
      if (!/^[1-9]\d{5}$/.test(d.pincode)) e.pincode = 'Enter a 6-digit PIN code.';
    }
    if (s === 2) {
      if (biz) { if (d.bizName.trim().length < 2) e.bizName = 'Enter the business name.'; if (!d.constitution) e.constitution = 'Choose your business type.'; if (!d.vintage) e.vintage = 'Enter years in business.'; if (d.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(d.gstin)) e.gstin = 'This GST number doesn’t look right.'; }
      else { if (d.empType === 'salaried' && d.employer.trim().length < 2) e.employer = 'Enter your employer’s name.'; if (!las && !d.experience) e.experience = 'Enter your work experience.'; }
    }
    if (s === 3 && las) { if (!pledge.length) e.pledge = 'Choose at least one type of investment.'; if (num(d.income) < 1000) e.income = 'Enter the rough value of your investments.'; if (num(d.amount) < 1000) e.amount = 'Enter how much money you need.'; }
    else if (s === 3) { if (num(d.income) < 1000) e.income = biz ? 'Enter your yearly sales.' : 'Enter your monthly take-home pay.'; if (num(d.amount) < 1000) e.amount = 'Enter how much money you need.'; if (!d.purpose) e.purpose = 'Choose what the money is for.'; }
    if (s === 4) { if (!consent.share || !consent.bureau || !consent.terms) e.consent = 'Please tick the required boxes to continue.'; if (!kycMethod) e.kyc = 'Choose how you want to do KYC.'; }
    if (s === 5) { if (docList.some(([k]) => !files[k])) e.docs = 'Please upload all the documents to continue.'; }
    if (s === 9) { if (!declare) e.declare = 'Please tick the box to confirm.'; }
    return e;
  };
  const err = errors(step);
  const show = (k: string) => (tried ? err[k] : undefined);
  const a = (k: string) => ({ 'aria-invalid': !!show(k), 'aria-describedby': show(k) ? `${k}-err` : undefined });

  const go = (to: number) => { setDir(to > step ? 1 : -1); setTried(false); setStep(to); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const next = () => { setTried(true); if (Object.keys(err).length) return; go(step + 1); };

  const call = async <R extends { message: string }>(s: number, fn: () => Promise<R>) => { setBusy(true); const r = await fn(); setBusy(false); setMsg((m) => ({ ...m, [s]: r.message })); return r; };

  const pickFile = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    if (!/(pdf|jpe?g|png)$/i.test(f.name)) { setMsg((m) => ({ ...m, 5: 'Only PDF, JPG or PNG files are accepted.' })); return; }
    if (f.size > 5 * 1024 * 1024) { setMsg((m) => ({ ...m, 5: 'Each file must be 5 MB or smaller.' })); return; }
    setFiles({ ...files, [k]: f }); setMsg((m) => ({ ...m, 5: '' }));
  };

  // indicative numbers (illustrative assumptions, shown to user)
  const monthly = biz ? num(d.income) / 12 * 0.15 : num(d.income);
  const headroom = Math.max(0, monthly * 0.5 - num(d.existing));
  const indicative = principalFor(headroom, 14, 36);

  const body: ReactNode[] = [
    /* 0 */ <div className="grid gap-6" key={0}>
      <fieldset><legend className="label">What do you need?</legend>
        <div className="grid gap-3 sm:grid-cols-3">{[['personal', 'Personal Loan'], ['business', 'Business Loan'], ['securities', 'Loan Against Shares / Mutual Funds / Insurance']].map(([v, l]) => (
          <label key={v} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold ring-1 ${d.product === v ? 'bg-ice text-navy ring-sapphire' : 'bg-ivory ring-charcoal/10'}`}><input type="radio" name="product" className="accent-[#0B1F3F]" checked={d.product === v} onChange={() => setD({ ...d, product: v })} />{l}</label>))}
        </div></fieldset>
      <Field id="ap-mob" label="Mobile number" error={show('mobile')}>
        <div className="flex gap-2"><span className="field !w-auto flex items-center font-semibold text-charcoal/60">+91</span><input id="ap-mob" className="field" inputMode="numeric" autoComplete="tel-national" value={d.mobile} onChange={(e) => { if (otpSent) { setOtpSent(false); setOtpErr(''); } set('mobile', (v) => v.replace(/\D/g, '').slice(0, 10))(e); }} {...a('mobile')} /></div>
      </Field>
      {!otpSent ? (
        <Btn variant="ghost" icon={false} disabled={busy || !/^[6-9]\d{9}$/.test(d.mobile)} onClick={async () => { const r = await call(0, () => api.sendOtp(d.mobile)); if (r.ok) { setOtpRef(r.otpRef); setVerified(null); setOtpErr(''); } setOtpSent(r.ok); }}>{busy ? <Loader2 className="size-4 animate-spin" /> : 'Send OTP'}</Btn>
      ) : (
        <Field id="ap-otp" label="6-digit OTP" error={show('otp') || otpErr || undefined}><input id="ap-otp" className="field tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code" value={d.otp} onChange={(e) => { setOtpErr(''); set('otp', (v) => v.replace(/\D/g, '').slice(0, 6))(e); }} {...a('otp')} /></Field>
      )}
      {msg[0] && <Pending title="Mobile number not verified">{msg[0]} No OTP was sent. You can still look through the next steps, but your number is not verified.</Pending>}
    </div>,

    /* 1 */ <div className="grid gap-5 sm:grid-cols-2" key={1}>
      <div className="sm:col-span-2"><Field id="ap-name" label="Full name (as on PAN)" error={show('name')}><input id="ap-name" className="field" autoComplete="name" value={d.name} onChange={set('name')} {...a('name')} /></Field></div>
      <Field id="ap-dob" label="Date of birth" error={show('dob')}><input id="ap-dob" type="date" className="field" autoComplete="bday" value={d.dob} onChange={set('dob')} {...a('dob')} /></Field>
      <Field id="ap-pan" label="PAN" error={show('pan')} hint="Kept only on this screen. Not saved anywhere."><input id="ap-pan" className="field uppercase" autoComplete="off" maxLength={10} value={d.pan} onChange={set('pan', (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ''))} {...a('pan')} /></Field>
      <Field id="ap-email" label="Email" error={show('email')}><input id="ap-email" type="email" className="field" autoComplete="email" value={d.email} onChange={set('email')} {...a('email')} /></Field>
      <Field id="ap-pin" label="Home PIN code" error={show('pincode')}><input id="ap-pin" className="field" inputMode="numeric" autoComplete="postal-code" value={d.pincode} onChange={set('pincode', (v) => v.replace(/\D/g, '').slice(0, 6))} {...a('pincode')} /></Field>
    </div>,

    /* 2 */ biz ? (
      <div className="grid gap-5 sm:grid-cols-2" key={2}>
        <div className="sm:col-span-2"><Field id="ap-biz" label="Business name" error={show('bizName')}><input id="ap-biz" className="field" autoComplete="organization" value={d.bizName} onChange={set('bizName')} {...a('bizName')} /></Field></div>
        <Field id="ap-con" label="Business type" error={show('constitution')}><select id="ap-con" className="field" value={d.constitution} onChange={set('constitution')} {...a('constitution')}><option value="">Select</option><option>Proprietorship</option><option>Partnership</option><option>LLP</option><option>Private limited company</option><option>Other</option></select></Field>
        <Field id="ap-vin" label="Years in business" error={show('vintage')}><input id="ap-vin" className="field" inputMode="decimal" value={d.vintage} onChange={set('vintage', (v) => v.replace(/[^\d.]/g, ''))} {...a('vintage')} /></Field>
        <div className="sm:col-span-2"><Field id="ap-gst" label="GST number (optional)" error={show('gstin')}><input id="ap-gst" className="field uppercase" maxLength={15} value={d.gstin} onChange={set('gstin', (v) => v.toUpperCase())} {...a('gstin')} /></Field></div>
      </div>
    ) : (
      <div className="grid gap-5 sm:grid-cols-2" key={2}>
        <Field id="ap-emp" label="How do you earn?"><select id="ap-emp" className="field" value={d.empType} onChange={set('empType')}><option value="salaried">Salaried</option><option value="self">Self-employed professional</option><option value="business">Own business</option><option value="retired">Retired</option><option value="other">Other</option></select></Field>
        <Field id="ap-exp" label={las ? 'Work experience in years (optional)' : 'Work experience in years'} error={show('experience')}><input id="ap-exp" className="field" inputMode="decimal" value={d.experience} onChange={set('experience', (v) => v.replace(/[^\d.]/g, ''))} {...a('experience')} /></Field>
        {d.empType === 'salaried' && <div className="sm:col-span-2"><Field id="ap-er" label="Company you work for" error={show('employer')}><input id="ap-er" className="field" autoComplete="organization" value={d.employer} onChange={set('employer')} {...a('employer')} /></Field></div>}
      </div>
    ),

    /* 3 */ las ? (
      <div className="grid gap-5" key={3}>
        <fieldset><legend className="label">What will you pledge? (choose one or more)</legend>
          <div className="grid gap-3 sm:grid-cols-3">{['Shares', 'Mutual funds', 'Insurance policy'].map((x) => (
            <label key={x} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold ring-1 ${pledge.includes(x) ? 'bg-ice text-navy ring-sapphire' : 'bg-ivory ring-charcoal/10'}`}><input type="checkbox" className="size-4 accent-[#0B1F3F]" checked={pledge.includes(x)} onChange={() => setPledge(pledge.includes(x) ? pledge.filter((y) => y !== x) : [...pledge, x])} />{x}</label>))}
          </div>
          {show('pledge') && <p className="err">{show('pledge')}</p>}
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="ap-inc" label="Rough value of these investments (₹)" error={show('income')} hint="An estimate is fine. The lender checks the exact value."><input id="ap-inc" className="field" inputMode="numeric" value={d.income} onChange={set('income', money)} {...a('income')} /></Field>
          <Field id="ap-amt" label="How much money do you need? (₹)" error={show('amount')}><input id="ap-amt" className="field" inputMode="numeric" value={d.amount} onChange={set('amount', money)} {...a('amount')} /></Field>
        </div>
        <Notice>Only investments in your own name can be pledged. For insurance, it is usually policies with a surrender value (like endowment or money-back plans). Pure term plans usually don’t qualify.</Notice>
      </div>
    ) : <div className="grid gap-5 sm:grid-cols-2" key={3}>
      <Field id="ap-inc" label={biz ? 'Yearly sales (₹)' : 'Monthly take-home pay (₹)'} error={show('income')}><input id="ap-inc" className="field" inputMode="numeric" value={d.income} onChange={set('income', money)} {...a('income')} /></Field>
      <Field id="ap-ex" label="EMIs you already pay each month (₹)" hint="Enter 0 if none."><input id="ap-ex" className="field" inputMode="numeric" value={d.existing} onChange={set('existing', money)} /></Field>
      <Field id="ap-amt" label="How much money do you need? (₹)" error={show('amount')}><input id="ap-amt" className="field" inputMode="numeric" value={d.amount} onChange={set('amount', money)} {...a('amount')} /></Field>
      <Field id="ap-pur" label="What is it for?" error={show('purpose')}><select id="ap-pur" className="field" value={d.purpose} onChange={set('purpose')} {...a('purpose')}><option value="">Select</option>{(biz ? ['Day-to-day costs', 'Growing the business', 'Buying stock', 'Machines or equipment', 'Other'] : ['Travel', 'Home makeover', 'Studies', 'Medical bills', 'Wedding', 'Other']).map((p) => <option key={p}>{p}</option>)}</select></Field>
    </div>,

    /* 4 */ <div className="grid gap-6" key={4}>
      <fieldset className="grid gap-3"><legend className="label">Your permission</legend>
        {([['share', 'I allow DigiKarz to share my application with its lending partner(s) so they can review it.', true], ['bureau', 'I allow the lender to check my credit score and credit report for this application.', true], ['terms', <>I have read the <Link to="terms" className="font-semibold text-navy underline">Terms</Link> and <Link to="privacy" className="font-semibold text-navy underline">Privacy Policy</Link>.</>, true], ['comms', 'Send me updates by SMS, email or WhatsApp.', false]] as const).map(([k, l, req]) => (
          <label key={k} className="flex cursor-pointer gap-3 rounded-2xl bg-ivory p-4 text-[15px] leading-relaxed ring-1 ring-charcoal/5">
            <input type="checkbox" className="mt-1 size-5 flex-none accent-[#0B1F3F]" checked={consent[k]} onChange={(e) => setConsent({ ...consent, [k]: e.target.checked })} />
            <span>{l} {req ? <span className="text-[#A2381F]" aria-label="required">*</span> : <span className="text-charcoal/50">(optional)</span>}</span>
          </label>
        ))}
        {show('consent') && <p className="err">{show('consent')}</p>}
        <p className="text-[13px] text-charcoal/55">You can take back your permission any time by contacting us. We use your data only for this application.</p>
      </fieldset>
      <fieldset><legend className="label">How do you want to do KYC?</legend>
        <div className="grid gap-3 sm:grid-cols-3">{['DigiLocker', 'Existing KYC record (CKYC)', 'Video call KYC'].map((m) => (
          <label key={m} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold ring-1 ${kycMethod === m ? 'bg-ice text-navy ring-sapphire' : 'bg-ivory ring-charcoal/10'}`}><input type="radio" name="kyc" className="accent-[#0B1F3F]" checked={kycMethod === m} onChange={() => setKycMethod(m)} />{m}</label>))}
        </div>
        {show('kyc') && <p className="err">{show('kyc')}</p>}
      </fieldset>
      {kycMethod && <Btn variant="ghost" icon={false} disabled={busy} onClick={() => call(4, api.startKyc)}>{busy ? <Loader2 className="size-4 animate-spin" /> : `Start ${kycMethod}`}</Btn>}
      {msg[4] && <Pending title="KYC not completed">{msg[4]} Once live, the lender (or its authorised partner) will do your KYC.</Pending>}
    </div>,

    /* 5 */ <div className="grid gap-3" key={5}>
      {docList.map(([k, l]) => (
        <div key={k} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ivory p-4 ring-1 ring-charcoal/5">
          <div className="flex items-center gap-3">{files[k] ? <FileCheck2 className="size-5 text-sapphire" /> : <Upload className="size-5 text-gold-dark" />}<div><p className="font-semibold">{l}</p><p className="text-[13px] text-charcoal/55">{files[k] ? `${files[k]!.name} · ${(files[k]!.size / 1024).toFixed(0)} KB` : 'PDF, JPG or PNG, up to 5 MB'}</p></div></div>
          {files[k] ? <button onClick={() => setFiles({ ...files, [k]: null })} className="grid size-11 place-items-center rounded-full hover:bg-white" aria-label={`Remove ${l}`}><Trash2 className="size-4" /></button>
            : <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-white px-4 text-[14px] font-semibold text-navy ring-1 ring-navy/20 hover:ring-navy/50">Choose file<input type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png" onChange={pickFile(k)} /></label>}
        </div>
      ))}
      {(show('docs') || msg[5]) && <p className="err">{msg[5] || show('docs')}</p>}
      <p className="mt-2 text-[13px] text-charcoal/55">Your files stay on this screen only. In this preview they are not uploaded anywhere.</p>
    </div>,

    /* 6 */ las ? (
      <div className="grid gap-5" key={6}>
        <div className="grid gap-4 sm:grid-cols-2">
          {[['Value of your investments', inr(num(d.income))], ['Money you need', inr(num(d.amount))]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-ivory p-5"><p className="text-[13px] text-charcoal/60">{k}</p><p className="serif mt-1 text-[26px] font-semibold text-navy">{v}</p></div>
          ))}
        </div>
        <p className="text-[15px] text-charcoal/70">You can usually borrow only a part of what your investments are worth. How much depends on what you pledge (shares, equity funds, debt funds or a policy) and on the lender’s own limits. The lender will tell you the exact amount after checking your holdings.</p>
        <Notice>This is not an approval. The lender decides after checking your investments and your credit report.</Notice>
      </div>
    ) : (
      <div className="grid gap-5" key={6}>
        <div className="grid gap-4 sm:grid-cols-3">
          {[['Money you asked for', inr(num(d.amount))], ['Room in your budget for EMIs', inr(headroom) + '/mo'], ['Rough loan range', 'Up to ' + inr(indicative)]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-ivory p-5"><p className="text-[13px] text-charcoal/60">{k}</p><p className="serif mt-1 text-[26px] font-semibold text-navy">{v}</p></div>
          ))}
        </div>
        <p className="text-[14px] text-charcoal/65">This is only a rough guide. We assumed up to half of your {biz ? 'estimated monthly profit (15% of sales)' : 'monthly pay'} can go to EMIs, at 14% interest for 3 years. These are our examples, not any lender’s rate or offer.</p>
        <Notice>This is not an approval. The lender decides after checking your details and your credit report.</Notice>
      </div>
    ),

    /* 7 */ <div className="grid gap-5" key={7}>
      <Btn variant="ghost" icon={false} disabled={busy} onClick={() => call(7, api.fetchOffers)}>{busy ? <Loader2 className="size-4 animate-spin" /> : 'Get offers from lenders'}</Btn>
      {msg[7] && <Pending title="No offers to show">{msg[7]} You’ll see an offer here only after a lender reviews your application.</Pending>}
      <div className="rounded-[24px] border border-dashed border-gold/40 p-6" aria-label="Offer layout preview">
        <div className="flex items-center justify-between"><p className="font-semibold">What an offer will show</p><PlaceholderTag /></div>
        <dl className="mt-4 grid gap-3 text-[15px] sm:grid-cols-2">{['Lender', 'Loan amount', 'Yearly cost of the loan (APR)', 'Time to repay', 'EMI', 'Processing fee'].map((x) => <div key={x} className="flex justify-between gap-2 border-b hairline pb-2"><dt className="text-charcoal/60">{x}</dt><dd className="text-charcoal/40">From lender</dd></div>)}</dl>
      </div>
    </div>,

    /* 8 */ <div className="grid gap-5" key={8}>
      <Notice>Before you say yes, the lender must give you a Key Fact Statement (KFS). It is a one-page summary of your loan. Please read it fully.</Notice>
      <div className="overflow-hidden rounded-[24px] bg-ivory ring-1 ring-charcoal/5">
        <div className="flex items-center justify-between gap-3 bg-navy px-6 py-4 text-ivory"><p className="font-semibold">Key Fact Statement</p><PlaceholderTag dark>Issued by lender</PlaceholderTag></div>
        <dl className="divide-y divide-charcoal/10 px-6 text-[15px]">
          {['Lender’s name and RBI registration', 'Who helped arrange the loan', 'Loan amount and when you get it', 'Yearly cost of the loan (APR)', 'All fees and charges', 'EMI and repayment dates', 'Days you can cancel without penalty', 'Who to contact for complaints'].map((x) => <div key={x} className="flex flex-wrap justify-between gap-2 py-3.5"><dt className="font-medium">{x}</dt><dd className="text-charcoal/45">Provided by lender</dd></div>)}
        </dl>
      </div>
    </div>,

    /* 9 */ <div className="grid gap-5" key={9}>
      <dl className="grid gap-x-8 gap-y-3 rounded-[24px] bg-ivory p-6 text-[15px] sm:grid-cols-2">
        {[['Product', las ? 'Loan Against Investments' : biz ? 'Business Loan' : 'Personal Loan'], ['Mobile', d.mobile ? `+91 ••••••${d.mobile.slice(-4)}` : '—'], ['Name', d.name || '—'], ['PAN', d.pan ? `•••••${d.pan.slice(5)}` : '—'], ['Amount', inr(num(d.amount))], [las ? 'Pledging' : 'Purpose', (las ? pledge.join(', ') : d.purpose) || '—'], ['KYC method', kycMethod || '—'], ['Documents', `${Object.values(files).filter(Boolean).length} attached`]].map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b hairline pb-2"><dt className="text-charcoal/60">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
      <label className="flex cursor-pointer gap-3 rounded-2xl bg-white p-4 text-[15px] ring-1 ring-charcoal/10"><input type="checkbox" className="mt-1 size-5 flex-none accent-[#0B1F3F]" checked={declare} onChange={(e) => setDeclare(e.target.checked)} /><span>I confirm my details are true and complete. I understand the lender decides whether to approve. <span className="text-[#A2381F]">*</span></span></label>
      {show('declare') && <p className="err">{show('declare')}</p>}
      {msg[9] && <Pending title="Application not submitted">{msg[9]} Nothing was sent to any lender. Your details are only on this screen.</Pending>}
    </div>,

    /* 10 */ <div className="grid gap-6" key={10}>
      {submitted && <Notice tone="gold">Draft number <strong>{submitted.ref}</strong>. This is a preview only. It is not registered with any lender.</Notice>}
      <ol className="relative grid gap-0 border-l-2 border-ice pl-8">
        {[['Application started', 'done'], ['Sent to lender', 'pending'], ['KYC check', 'pending'], ['Lender reviews your application', 'pending'], [las ? 'Pledge of investments' : 'Offer and loan terms', 'pending'], ['Money sent to your bank', 'pending']].map(([t, s]) => (
          <li key={t} className="relative pb-7 last:pb-0">
            <span className={`absolute -left-[43px] grid size-7 place-items-center rounded-full ${s === 'done' ? 'bg-navy text-ivory' : 'bg-white text-charcoal/40 ring-2 ring-ice'}`}>{s === 'done' ? <Check className="size-4" /> : <CircleDot className="size-3.5" />}</span>
            <p className="font-semibold">{t}</p><p className="text-[14px] text-charcoal/55">{s === 'done' ? 'Done' : 'Not started yet'}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3"><Btn to="track" variant="ghost">Track application</Btn><Btn to="home" icon={false} variant="ghost">Back to home</Btn></div>
    </div>,
  ];

  const isLast = step === STEPS.length - 1;
  const ownToken = verified && verified.mobile === d.mobile ? verified : null;
  const onPrimary = async () => {
    // [backend] step 1: check the OTP with SLiQ before moving on
    if (step === 0 && otpSent && !ownToken) {
      setTried(true); if (Object.keys(err).length) return;
      setBusy(true);
      const r = await api.verifyOtp(d.mobile, otpRef, d.otp);
      setBusy(false);
      if (!r.ok) {
        setOtpErr(r.error);
        if (r.code === 'otp_expired') { setOtpSent(false); setD({ ...d, otp: '' }); setMsg((m) => ({ ...m, 0: '' })); }
        return;
      }
      setVerified({ proof: r.proof, sliqToken: r.sliqToken, reqId: r.reqId, sharesReqId: r.sharesReqId, mobile: d.mobile });
      next(); return;
    }
    // [backend] step 5 for shares / mutual funds: save lead, then open the partner journey
    if (step === 4 && viaPartner) {
      setTried(true); if (Object.keys(err).length) return;
      setBusy(true);
      const r = await api.startSecuritiesJourney({
        name: d.name.trim(), mobile: d.mobile, amount: d.amount, pledge_type: pledge.join(', '),
        consent_contact: consent.terms, consent_share: consent.share,
        otp_proof: ownToken?.proof, sliq_token: ownToken?.sliqToken, sliq_req_id: ownToken?.reqId,
      });
      if (!r.ok) {
        setBusy(false);
        if (r.error === 'partner_unavailable') { setSubmitted({ ref: '' }); go(10); return; }
        setMsg((m) => ({ ...m, 4: r.error })); return;
      }
      const ref = r.leadId.slice(0, 8).toUpperCase();
      try { await launchSliq({ token: r.token, otpRef: r.otpRef, reqId: r.reqId, mobile10: d.mobile }, () => { setSubmitted({ ref }); go(10); }); }
      catch { setSubmitted({ ref }); go(10); }
      finally { setBusy(false); }
      return;
    }
    if (step === 9) {
      setTried(true); if (!declare) return;
      // [backend] save the application as a lead
      setBusy(true);
      const r = await api.submitLead({
        product: las ? 'insurance' : biz ? 'business' : 'personal',
        name: d.name.trim(), mobile: d.mobile, email: d.email.trim(), pincode: d.pincode, amount: d.amount,
        business_name: biz ? d.bizName.trim() : undefined, pledge_type: las ? pledge.join(', ') : undefined,
        consent_contact: consent.terms, consent_share: consent.share,
        otp_proof: ownToken?.proof,
      });
      setBusy(false);
      if (!r.ok) { setMsg((m) => ({ ...m, 9: r.error })); return; }
      setSubmitted({ ref: r.id.slice(0, 8).toUpperCase() });
      go(10); return;
    }
    next();
  };

  return (
    <section className="relative pt-28 pb-14">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_40%_at_80%_0%,#EAF0F9,transparent_70%)]" aria-hidden />
      <div className="wrap relative">
        <p className="inline-flex items-center gap-3 text-sm font-semibold text-gold-dark"><span className="h-px w-8 bg-gold" />Apply online</p>
        <h1 className="mt-4 text-[clamp(26px,3vw,36px)] font-semibold">Apply in a few easy steps.</h1>
        <div className="mt-6"><Notice>This is a preview. It is not connected to any lender yet, so OTP, KYC, offers and submission won’t actually happen. Nothing you type leaves this screen.</Notice></div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside aria-label="Application steps">
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-ice lg:hidden"><motion.div className="h-full rounded-full bg-gradient-to-r from-navy to-gold" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
            <p className="text-[14px] font-semibold text-charcoal/60 lg:hidden">Step {step + 1} of {STEPS.length}: {STEPS[step]}</p>
            <ol className="hidden gap-1 lg:grid">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <button disabled={i > step || submitted !== null && i < 10} onClick={() => go(i)} className={`flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-[14px] font-medium transition-colors ${i === step ? 'bg-white text-navy shadow-soft' : i < step ? 'text-charcoal/80 hover:bg-white/60' : 'text-charcoal/40'}`} aria-current={i === step ? 'step' : undefined}>
                    <span className={`grid size-7 flex-none place-items-center rounded-full text-[12px] font-bold ${i < step ? 'bg-navy text-ivory' : i === step ? 'bg-gold text-charcoal' : 'bg-white ring-1 ring-charcoal/10'}`}>{i < step ? <Check className="size-3.5" /> : i + 1}</span>{s}
                  </button>
                </li>
              ))}
            </ol>
          </aside>

          <div className="overflow-hidden rounded-[32px] bg-white p-6 shadow-lift md:p-10">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div key={step} custom={dir} initial={{ opacity: 0, x: 30 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 * dir }} transition={{ duration: .35, ease: [0.22, 1, 0.36, 1] }}>
                <p className="text-[13px] font-bold text-gold-dark">Step {step + 1} of {STEPS.length}</p>
                <h2 className="mb-8 mt-1 text-[clamp(22px,2.4vw,28px)] font-semibold">{STEPS[step]}</h2>
                {body[step]}
              </motion.div>
            </AnimatePresence>
            {!isLast && (
              <div className="mt-10 flex items-center justify-between gap-3 border-t hairline pt-6">
                <button onClick={() => go(step - 1)} disabled={step === 0} className="inline-flex min-h-12 items-center gap-1 rounded-full px-4 text-[15px] font-semibold text-charcoal/70 hover:bg-ivory disabled:opacity-30"><ChevronLeft className="size-4" />Back</button>
                <Btn onClick={onPrimary} disabled={busy}>{step === 9 ? 'Submit' : 'Continue'}</Btn>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
