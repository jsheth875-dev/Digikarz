import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { emi, inr, inrShort } from '../lib/finance';
import { Btn } from './ui';

function AnimatedNumber({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => inr(v));
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration: 0.5, ease: 'easeOut' });
    return c.stop;
  }, [value]);
  return <motion.span>{text}</motion.span>;
}

function Slider({ id, label, value, min, max, step, onChange, display, minLabel, maxLabel }: {
  id: string; label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string; minLabel: string; maxLabel: string;
}) {
  const p = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-semibold text-charcoal/80">{label}</label>
        <output htmlFor={id} className="serif whitespace-nowrap text-[20px] font-bold text-navy">{display}</output>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ ['--p' as string]: `${p}%` }} />
      <div className="mt-0.5 flex justify-between text-[12px] text-charcoal/45"><span>{minLabel}</span><span>{maxLabel}</span></div>
    </div>
  );
}

export function Donut({ principal, interest }: { principal: number; interest: number }) {
  const total = principal + interest || 1;
  const R = 70, C = 2 * Math.PI * R;
  const pShare = principal / total;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[150px] [&_span:first-child]:hidden">
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" aria-hidden>
        <defs><linearGradient id="dn-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E8D5A8" /><stop offset="1" stopColor="#A88A50" /></linearGradient></defs>
        <circle cx="90" cy="90" r={R} fill="none" stroke="url(#dn-g)" strokeWidth="18" />
        <motion.circle cx="90" cy="90" r={R} fill="none" stroke="#0B1F3F" strokeWidth="18" strokeLinecap="butt"
          strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - pShare) }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] text-charcoal/60">Loan share</span>
        <span className="serif text-[17px] font-bold text-navy">{Math.round(pShare * 100)}%</span>
      </div>
    </div>
  );
}

export default function EmiCalculator({ compact = false }: { compact?: boolean }) {
  const [amount, setAmount] = useState(500000);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(3);
  const r = useMemo(() => {
    const m = emi(amount, rate, years * 12);
    const total = m * years * 12;
    return { m, total, interest: total - amount };
  }, [amount, rate, years]);

  return (
    <div className="glass relative overflow-hidden rounded-[22px] p-5 shadow-lift">
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-sapphire/15 blur-3xl" aria-hidden />
      <div className="relative grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="grid content-start gap-3.5">
          <Slider id="emi-amt" label="Loan amount" value={amount} min={50000} max={5000000} step={10000} onChange={setAmount} display={inrShort(amount)} minLabel="₹50K" maxLabel="₹50 L" />
          <Slider id="emi-rate" label="Interest rate (per year)" value={rate} min={6} max={30} step={0.25} onChange={setRate} display={`${rate.toFixed(2)}%`} minLabel="6%" maxLabel="30%" />
          <Slider id="emi-ten" label="Time to repay" value={years} min={1} max={10} step={1} onChange={setYears} display={`${years} ${years === 1 ? 'year' : 'years'}`} minLabel="1 yr" maxLabel="10 yrs" />
          <p className="text-[12px] leading-snug text-charcoal/55">These numbers are just for planning. They are not an offer. The lender decides the real interest rate, fees and time to repay.</p>
        </div>
        <div className="rounded-[18px] bg-white/85 p-5 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[13px] font-semibold text-charcoal/60">Monthly EMI</p>
              <p className="serif mt-1 text-[clamp(28px,2.8vw,36px)] font-bold leading-none text-navy" aria-live="polite"><AnimatedNumber value={r.m} /></p>
            </div>
            {!compact && <div className="w-[92px] flex-none"><Donut principal={amount} interest={r.interest} /></div>}
          </div>
          <dl className="mt-4 grid gap-2 text-[14px]">
            <div className="flex items-center justify-between gap-3"><dt className="flex items-center gap-2 text-charcoal/70"><span className="size-2.5 rounded-full bg-navy" />Principal</dt><dd className="font-semibold whitespace-nowrap">{inr(amount)}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="flex items-center gap-2 text-charcoal/70"><span className="size-2.5 rounded-full bg-gold" />Total interest</dt><dd className="font-semibold whitespace-nowrap"><AnimatedNumber value={r.interest} /></dd></div>
            <div className="flex items-center justify-between gap-3 border-t hairline pt-3"><dt className="font-semibold">Total repayment</dt><dd className="font-bold whitespace-nowrap text-navy"><AnimatedNumber value={r.total} /></dd></div>
          </dl>
          <div className="mt-4 flex gap-2"><Btn to="eligibility" variant="gold" className="!min-h-11 flex-1">Check eligibility</Btn><Btn to="calculators" variant="ghost" icon={false} className="!min-h-11">More calculators</Btn></div>
        </div>
      </div>
    </div>
  );
}
