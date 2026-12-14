import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Briefcase, Building2, Stethoscope, Check, RotateCcw, ShieldCheck, ChevronLeft, ArrowRight, Hand } from 'lucide-react';
import { emi, inr, num, principalFor } from '../lib/finance';
import { Btn, Notice } from './ui';

type Form = { employment: string; income: string; amount: string; existing: string; city: string; mobile: string };
const empty: Form = { employment: '', income: '', amount: '', existing: '', city: '', mobile: '' };

const employment = [
  { v: 'salaried', l: 'Salaried', I: Briefcase },
  { v: 'professional', l: 'Self-employed professional', I: Stethoscope },
  { v: 'business', l: 'Self-employed business', I: Building2 },
];

/** Assumptions used only to illustrate an indicative range. Shown to the user and adjustable. */
const ASSUMED_EMI_SHARE = 0.5; // share of monthly income available for all EMIs

function validate(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {};
  if (!f.employment) e.employment = 'Choose your employment type.';
  if (num(f.income) < 1000) e.income = 'Enter your monthly take-home pay.';
  if (num(f.amount) < 1000) e.amount = 'Enter how much money you need.';
  if (f.existing === '') e.existing = 'Enter 0 if you have no EMIs.';
  if (f.city.trim().length < 2) e.city = 'Enter your city.';
  if (!/^[6-9]\d{9}$/.test(f.mobile)) e.mobile = 'Enter a 10-digit Indian mobile number.';
  return e;
}

export default function EligibilityChecker() {
  const [f, setF] = useState<Form>(empty);
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<'form' | 'checking' | 'result'>('form');
  const [rate, setRate] = useState(14);
  const [years, setYears] = useState(3);
  const errors = validate(f);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const inputRef = useRef<HTMLInputElement>(null);
  const progress = step / 6;
  useEffect(() => { if (state === 'form' && step > 0) inputRef.current?.focus({ preventScroll: true }); }, [step, state]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value;
    if (k === 'mobile') v = v.replace(/\D/g, '').slice(0, 10);
    if (k === 'income' || k === 'amount' || k === 'existing') v = v.replace(/[^\d]/g, '') ? Number(v.replace(/[^\d]/g, '')).toLocaleString('en-IN') : '';
    setF({ ...f, [k]: v });
  };

  const keys: (keyof Form)[] = ['employment', 'income', 'amount', 'existing', 'city', 'mobile'];
  const next = () => {
    setTouched(true);
    if (errors[keys[step]]) return;
    setTouched(false);
    if (step < keys.length - 1) { setDir(1); setStep(step + 1); return; }
    setState('checking');
    setTimeout(() => setState('result'), 1400);
  };
  const back = () => { if (step > 0) { setTouched(false); setDir(-1); setStep(step - 1); } };
  const submit = (e: React.FormEvent) => { e.preventDefault(); next(); };
  const swipeRef = useRef({ next, back });
  swipeRef.current = { next, back };

  const income = num(f.income), existing = num(f.existing), amount = num(f.amount);
  const capacity = Math.max(0, income * ASSUMED_EMI_SHARE - existing);
  const maxLoan = principalFor(capacity, rate, years * 12);
  const neededEmi = emi(amount, rate, years * 12);
  const verdict = capacity <= 0 ? 'none' : amount <= maxLoan ? 'within' : 'above';

  const err = (k: keyof Form) => touched && errors[k] ? <p className="err" id={`${k}-err`}>{errors[k]}</p> : null;
  const aria = (k: keyof Form) => ({ 'aria-invalid': touched && !!errors[k], 'aria-describedby': touched && errors[k] ? `${k}-err` : undefined });

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-white p-6 shadow-lift md:p-8">
      {/* progress */}
      <div className="mb-6 flex items-center gap-4">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-ice" role="progressbar" aria-label="Form completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <motion.div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-navy via-sapphire to-gold" animate={{ width: `${state === 'form' ? progress * 100 : 100}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
        </div>
        <span className="whitespace-nowrap text-[13px] font-semibold text-charcoal/60">{state === 'form' ? `Question ${step + 1} of 6` : 'Complete'}</span>
      </div>

      <AnimatePresence mode="wait">
        {state === 'form' && (
          <motion.form key="f" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -10 }}>
            <div className="relative min-h-[230px] touch-pan-y select-none sm:select-auto"
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && (e.target as HTMLElement).tagName === 'INPUT') return;
                const sx = e.clientX, sy = e.clientY;
                const up = (u: PointerEvent) => {
                  removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel);
                  const dx = u.clientX - sx, dy = u.clientY - sy;
                  if (Math.abs(dx) > 60 && Math.abs(dy) < 60) { if (dx < 0) swipeRef.current.next(); else swipeRef.current.back(); }
                };
                const cancel = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); };
                addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
              }}>
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div key={step} custom={dir}
                  initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }}
                  transition={{ duration: .28, ease: [0.22, 1, 0.36, 1] }}>
                  {step === 0 && (
                    <fieldset>
                      <legend className="mb-4 text-[clamp(20px,2.2vw,26px)] font-bold text-charcoal">How do you earn?</legend>
                      <div className="grid gap-3">
                        {employment.map(({ v, l, I }) => (
                          <label key={v} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-[16px] font-semibold ring-1 transition-all ${f.employment === v ? 'bg-ice text-navy ring-sapphire' : 'bg-ivory ring-charcoal/10 hover:ring-charcoal/25'}`}>
                            <input type="radio" name="employment" value={v} checked={f.employment === v} className="sr-only"
                              onChange={() => { setF({ ...f, employment: v }); setTouched(false); setTimeout(() => { setDir(1); setStep(1); }, 220); }} />
                            <I className="size-5 shrink-0 text-gold-dark" aria-hidden />{l}
                            {f.employment === v && <Check className="ml-auto size-4" aria-hidden />}
                          </label>
                        ))}
                      </div>
                      {err('employment')}
                    </fieldset>
                  )}
                  {step > 0 && (() => {
                    const q = ({
                      1: { k: 'income', label: 'What is your monthly take-home pay?', ph: 'e.g. 85,000', hint: 'After tax and deductions.', inr: true },
                      2: { k: 'amount', label: 'How much money do you need?', ph: 'e.g. 5,00,000', hint: 'A rough amount is fine.', inr: true },
                      3: { k: 'existing', label: 'How much do you already pay in EMIs each month?', ph: '0 if none', hint: 'Add up all current loan and card EMIs.', inr: true },
                      4: { k: 'city', label: 'Which city do you live in?', ph: 'e.g. Surat', hint: '', inr: false },
                      5: { k: 'mobile', label: 'Your mobile number', ph: '10-digit mobile', hint: 'We use this only to continue your application. In this preview it isn’t sent anywhere.', inr: false },
                    } as const)[step as 1 | 2 | 3 | 4 | 5];
                    const k = q.k as keyof Form;
                    return (
                      <div>
                        <label htmlFor={`el-${k}`} className="mb-4 block text-[clamp(20px,2.2vw,26px)] font-bold leading-tight text-charcoal">{q.label}</label>
                        <div className="flex gap-2">
                          {(q.inr || k === 'mobile') && <span className="field !w-auto flex items-center text-[18px] font-bold text-charcoal/60">{k === 'mobile' ? '+91' : '₹'}</span>}
                          <input ref={inputRef} id={`el-${k}`} className="field !min-h-[58px] !text-[20px] font-semibold"
                            inputMode={k === 'city' ? 'text' : 'numeric'} autoComplete={k === 'city' ? 'address-level2' : k === 'mobile' ? 'tel-national' : 'off'}
                            placeholder={q.ph} value={f[k]} onChange={set(k)} {...aria(k)} />
                        </div>
                        {err(k)}
                        {q.hint && !(touched && errors[k]) && <p className="mt-2 text-[13px] text-charcoal/55">{q.hint}</p>}
                      </div>
                    );
                  })()}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button type="button" onClick={back} disabled={step === 0} className="inline-flex min-h-12 items-center gap-1 rounded-full px-4 text-[15px] font-semibold text-charcoal/70 hover:bg-ivory disabled:invisible"><ChevronLeft className="size-4" />Back</button>
              <div className="flex gap-1.5" aria-hidden>{keys.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-navy' : i < step ? 'w-1.5 bg-sapphire' : 'w-1.5 bg-charcoal/20'}`} />)}</div>
              <button type="submit" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-navy px-6 text-[15px] font-bold text-ivory shadow-[0_10px_30px_-10px_rgba(11,31,63,.6)] hover:bg-[#081830]">{step === 5 ? 'Check' : 'Next'}<ArrowRight className="size-4" /></button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 text-[12.5px] text-charcoal/55">
              <Hand className="size-3.5" aria-hidden /><span className="sm:hidden">Swipe left for next, right to go back</span><span className="hidden sm:inline">Press Enter or Next to continue</span>
              <span className="mx-1">·</span><ShieldCheck className="size-3.5 text-sapphire" />Doesn’t affect your credit score
            </p>
          </motion.form>
        )}

        {state === 'checking' && (
          <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid place-items-center py-16 text-center" role="status">
            <div className="relative size-20">
              <motion.span className="absolute inset-0 rounded-full border-2 border-gold/30 border-t-navy" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }} />
              <span className="serif absolute inset-0 grid place-items-center text-[30px] text-gold-dark">₹</span>
            </div>
            <p className="mt-6 text-[17px] font-semibold">Working out your estimate</p>
            <p className="mt-1 text-[14px] text-charcoal/60">Using only the numbers you entered.</p>
          </motion.div>
        )}

        {state === 'result' && (
          <motion.div key="r" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6" aria-live="polite">
            <div>
              <p className="text-[14px] font-semibold text-gold-dark">Indicative result</p>
              <h3 className="mt-2 text-[clamp(22px,2.4vw,28px)] font-semibold text-charcoal">
                {verdict === 'within' && 'Good news: this amount looks possible.'}
                {verdict === 'above' && 'This amount may be too high for now.'}
                {verdict === 'none' && 'Your current EMIs leave little room for a new loan.'}
              </h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[['Estimated room for EMIs', inr(capacity) + '/mo'], ['EMI on your request', inr(neededEmi) + '/mo'], ['Indicative loan range', 'Up to ' + inr(maxLoan)]].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-ivory p-5 ring-1 ring-charcoal/5"><p className="text-[13px] text-charcoal/60">{k}</p><p className="serif mt-1 text-[26px] font-semibold text-navy">{v}</p></div>
              ))}
            </div>
            <div className="grid gap-5 rounded-2xl bg-ice/60 p-5 sm:grid-cols-2">
              <div><label htmlFor="el-r" className="label">Assumed interest rate: {rate}% p.a.</label><input id="el-r" type="range" min={8} max={30} step={0.5} value={rate} onChange={(e) => setRate(+e.target.value)} style={{ ['--p' as string]: `${((rate - 8) / 22) * 100}%` }} /></div>
              <div><label htmlFor="el-y" className="label">Assumed tenure: {years} {years > 1 ? 'years' : 'year'}</label><input id="el-y" type="range" min={1} max={7} step={1} value={years} onChange={(e) => setYears(+e.target.value)} style={{ ['--p' as string]: `${((years - 1) / 6) * 100}%` }} /></div>
              <p className="text-[13px] leading-relaxed text-charcoal/65 sm:col-span-2">This illustration assumes up to {ASSUMED_EMI_SHARE * 100}% of your income can go towards all EMIs, with the rate and tenure above. These are illustrative assumptions, not any lender’s policy or rate.</p>
            </div>
            <Notice>This is only a rough guide, not an offer or approval. The lender makes the final decision.</Notice>
            <div className="flex flex-wrap gap-3">
              <Btn to="apply">Continue to application</Btn>
              <Btn variant="ghost" icon={false} onClick={() => { setState('form'); setTouched(false); setStep(0); }}><span className="inline-flex items-center gap-2"><RotateCcw className="size-4" />Edit details</span></Btn>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
