import { motion, animate, useMotionValue, useTransform, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, ArrowLeft, Info } from 'lucide-react';
import { calcs, groups, fmt, type Calc, type Input } from '../lib/calcs';
import { Link } from '../lib/router';
import { Btn, SectionHead, PageHero } from '../components/ui';
import { themes } from '../components/ProductCard';

/* ---------- small header illustrations (objects only, no characters) ---------- */
function GroupArt({ id }: { id: 'emi' | 'eligibility' | 'investment' }) {
  const g = (
    <defs>
      <linearGradient id={`ga-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3E3BC" /><stop offset="1" stopColor="#A88A50" /></linearGradient>
    </defs>
  );
  if (id === 'emi') return (
    <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden>{g}
      <path d="M86 26 L112 14 L138 26 Z" fill="#0B1F3F" />
      {[92, 104, 116, 128].map((x) => <rect key={x} x={x - 2} y="28" width="5" height="30" fill="#24497F" />)}
      <rect x="86" y="58" width="52" height="5" fill="#0B1F3F" />
      <rect x="36" y="34" width="44" height="60" rx="7" fill="#fff" stroke="#0B1F3F" strokeWidth="2.5" />
      <rect x="42" y="40" width="32" height="12" rx="2" fill="#EAF0F9" /><text x="70" y="50" textAnchor="end" fontSize="9" fontWeight="700" fill="#0B1F3F" fontFamily="Manrope">₹</text>
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={43 + c * 11} y={58 + r * 11} width="8" height="7" rx="1.5" fill={r === 2 && c === 2 ? '#C6A76D' : '#D3DEEC'} />))}
      <circle cx="20" cy="70" r="14" fill={`url(#ga-${id})`} /><text x="20" y="75" textAnchor="middle" fontSize="14" fontWeight="800" fill="#5E4A26" fontFamily="Manrope">₹</text>
      <circle cx="104" cy="82" r="10" fill={`url(#ga-${id})`} />
    </svg>
  );
  if (id === 'eligibility') return (
    <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden>{g}
      <rect x="62" y="6" width="50" height="66" rx="6" fill="#fff" stroke="#0B1F3F" strokeWidth="2.5" />
      <rect x="76" y="2" width="22" height="9" rx="3" fill="#0B1F3F" />
      {[22, 36, 50].map((y) => <g key={y}><circle cx="72" cy={y} r="4" fill="none" stroke="#2F7D6B" strokeWidth="2" /><path d={`M70 ${y} l1.6 1.6 l3 -3`} stroke="#2F7D6B" strokeWidth="1.6" fill="none" /><rect x="80" y={y - 2} width="24" height="4" rx="2" fill="#D3DEEC" /></g>)}
      <rect x="20" y="40" width="40" height="54" rx="7" fill="#fff" stroke="#0B1F3F" strokeWidth="2.5" />
      <rect x="26" y="46" width="28" height="10" rx="2" fill="#E6F5F0" />
      {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={27 + c * 14} y={62 + r * 10} width="11" height="6" rx="1.5" fill={r === 2 && c === 1 ? '#2F7D6B' : '#D3DEEC'} />))}
      <circle cx="122" cy="80" r="12" fill={`url(#ga-${id})`} /><path d="M116 80 l4 4 l8 -8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
  return (
    <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden>{g}
      <rect x="14" y="14" width="74" height="56" rx="6" fill="#fff" stroke="#0B1F3F" strokeWidth="2.5" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={24 + i * 15} y={58 - (i + 1) * 9} width="10" height={(i + 1) * 9} rx="2" fill={i === 3 ? '#2F64C4' : '#A9C3EA'} />)}
      <path d="M24 46 L42 38 L56 42 L80 22" stroke={`url(#ga-${id})`} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M80 22 l-8 1 4 6z" fill="#A88A50" />
      <circle cx="108" cy="66" r="22" fill={`url(#ga-${id})`} /><circle cx="108" cy="66" r="15" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
      <text x="108" y="73" textAnchor="middle" fontSize="20" fontWeight="800" fill="#5E4A26" fontFamily="Manrope">₹</text>
    </svg>
  );
}

/* ---------- hub: three category cards with list rows ---------- */
export function CalculatorHub({ heading = true }: { heading?: boolean }) {
  return (
    <section className="band bg-[#F3F6FC]" id="calculators">
      <div className="wrap">
        {heading && <SectionHead kicker="Free calculators" title="Plan before you borrow or invest." intro="Simple calculators that show your numbers instantly. No sign-up needed." />}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const t = themes[g.theme];
            return (
              <div key={g.id} className="overflow-hidden rounded-[22px] bg-white ring-1 ring-charcoal/10">
                <div className={`m-2.5 flex items-center justify-between gap-3 rounded-[16px] px-5 py-4 ${t.bg} ring-1 ${t.ring}`}>
                  <h3 className="max-w-[12ch] font-sans text-[22px] font-bold leading-tight text-charcoal" style={{ fontFamily: 'var(--font-sans)' }}>{g.title}</h3>
                  <div className="h-[84px] w-[118px] flex-none"><GroupArt id={g.id} /></div>
                </div>
                <ul>
                  {calcs.filter((c) => c.group === g.id).map((c) => (
                    <li key={c.id} className="border-t hairline first:border-t-0">
                      <Link to={c.id} className="group flex min-h-[60px] items-center justify-between gap-3 px-6 py-3 text-[16px] font-medium text-charcoal transition-colors hover:bg-ice/60 hover:text-navy">
                        {c.title}<ChevronRight className="size-5 flex-none transition-transform group-hover:translate-x-1" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- slider with editable number ---------- */
function Field({ inp, value, onChange }: { inp: Input; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(inp.unit === 'inr' ? value.toLocaleString('en-IN') : String(value)), [value]);
  const commit = () => {
    const n = Number(text.replace(/[^\d.]/g, ''));
    if (!isFinite(n) || text.trim() === '') { setText(String(value)); return; }
    onChange(Math.min(inp.max, Math.max(inp.min, n)));
  };
  const p = ((value - inp.min) / (inp.max - inp.min)) * 100;
  const id = `f-${inp.key}`;
  const suffix = inp.unit === 'pct' ? '%' : inp.unit === 'yrs' ? 'yrs' : inp.unit === 'mo' ? 'mo' : '';
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-semibold leading-tight text-charcoal/80" title={inp.hint}>{inp.label}</label>
        <div className="flex flex-none items-center rounded-lg bg-ice px-2.5 ring-1 ring-sapphire/20 focus-within:ring-2 focus-within:ring-sapphire">
          {inp.unit === 'inr' && <span className="text-[15px] font-bold text-navy">₹</span>}
          <input aria-label={`${inp.label} value`} className="h-9 w-[6.5rem] bg-transparent text-right text-[16px] font-bold text-navy outline-none" inputMode="decimal" value={text}
            onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { commit(); (e.target as HTMLInputElement).blur(); } }} />
          {suffix && <span className="ml-1 text-[14px] font-semibold text-navy/70">{suffix}</span>}
        </div>
      </div>
      <input id={id} type="range" min={inp.min} max={inp.max} step={inp.step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ ['--p' as string]: `${p}%` }} />
      <div className="mt-0.5 flex justify-between text-[11.5px] text-charcoal/45"><span>{fmt(inp.unit, inp.min)}</span><span>{fmt(inp.unit, inp.max)}</span></div>
      {inp.hint && <p className="text-[12px] leading-snug text-charcoal/55">{inp.hint}</p>}
    </div>
  );
}

function Big({ text }: { text: string }) {
  // animate numeric part of a ₹ string
  const reduce = useReducedMotion();
  const n = Number(text.replace(/[^\d.]/g, '')) || 0;
  const mv = useMotionValue(n);
  const out = useTransform(mv, (v) => text.startsWith('₹') ? '₹' + Math.round(v).toLocaleString('en-IN') : text);
  useEffect(() => { if (reduce || !text.startsWith('₹')) { mv.set(n); return; } const c = animate(mv, n, { duration: .45, ease: 'easeOut' }); return c.stop; }, [n]);
  return <motion.span>{out}</motion.span>;
}

function Split({ a, b }: { a: { label: string; value: number }; b: { label: string; value: number } }) {
  const total = Math.max(1, a.value + b.value), share = a.value / total;
  const R = 54, C = 2 * Math.PI * R;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 140 140" className="size-[76px] flex-none -rotate-90" aria-hidden>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#C6A76D" strokeWidth="18" />
        <motion.circle cx="70" cy="70" r={R} fill="none" stroke="#0B1F3F" strokeWidth="18" strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - share) }} transition={{ duration: .6 }} />
      </svg>
      <dl className="grid gap-1 text-[13px]">
        <div className="flex items-center gap-2"><span className="size-3 rounded-full bg-navy" /><dt className="text-charcoal/70">{a.label}</dt><dd className="font-bold">{Math.round(share * 100)}%</dd></div>
        <div className="flex items-center gap-2"><span className="size-3 rounded-full bg-gold" /><dt className="text-charcoal/70">{b.label}</dt><dd className="font-bold">{100 - Math.round(share * 100)}%</dd></div>
      </dl>
    </div>
  );
}

/* ---------- a single calculator page ---------- */
export function CalcPage({ id }: { id: string }) {
  const c = calcs.find((x) => x.id === id)! as Calc;
  const [v, setV] = useState<Record<string, number>>(() => Object.fromEntries(c.inputs.map((i) => [i.key, i.def])));
  const [ch, setCh] = useState<Record<string, string>>(() => Object.fromEntries((c.choices || []).map((x) => [x.key, x.def])));
  useEffect(() => {
    setV(Object.fromEntries(c.inputs.map((i) => [i.key, i.def])));
    setCh(Object.fromEntries((c.choices || []).map((x) => [x.key, x.def])));
  }, [id]);
  const res = useMemo(() => c.compute(v, ch), [v, ch, c]);
  const resRef = useRef<HTMLDivElement>(null);
  const [resVisible, setResVisible] = useState(false);
  useEffect(() => {
    const el = resRef.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setResVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el); return () => io.disconnect();
  }, [id]);
  const group = groups.find((g) => g.id === c.group)!;
  const related = calcs.filter((x) => x.group === c.group && x.id !== c.id);
  // keep "EMIs already paid" below total months in prepayment calcs
  const inputs = c.inputs.map((i) => (i.key === 'k' && v.y ? { ...i, max: v.y * 12 - 1 } : i));

  return (
    <>
      <section className="relative overflow-hidden pt-24 pb-4 md:pt-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_85%_0%,#EAF0F9,transparent_70%)]" aria-hidden />
        <div className="wrap relative">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-charcoal/60">
            <Link to="home" className="hover:text-navy">Home</Link><ChevronRight className="size-3.5" />
            <Link to="calculators" className="hover:text-navy">Calculators</Link><ChevronRight className="size-3.5" />
            <span className="text-charcoal">{c.short}</span>
          </nav>
          <h1 className="mt-2 text-[clamp(26px,3vw,36px)] font-bold">{c.title}</h1>
          <p className="mt-1.5 max-w-3xl text-[15px] text-charcoal/65">{c.intro}</p>
        </div>
      </section>

      <section className="pb-24 lg:pb-10">
        <div className="wrap grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className={`grid content-start gap-x-6 gap-y-4 rounded-[20px] bg-white p-5 shadow-soft ring-1 ring-charcoal/5 ${inputs.length + (c.choices?.length || 0) > 3 ? 'md:grid-cols-2' : ''}`}>
            {inputs.map((inp) => (
              <Field key={inp.key} inp={inp} value={Math.min(v[inp.key], inp.max)} onChange={(n) => setV((s) => {
                const next = { ...s, [inp.key]: n };
                if (inp.key === 'y' && next.k !== undefined) next.k = Math.min(next.k, n * 12 - 1);
                return next;
              })} />
            ))}
            {(c.choices || []).map((x) => (
              <fieldset key={x.key}>
                <legend className="mb-1.5 text-[14px] font-semibold text-charcoal/80">{x.label}</legend>
                <div className="flex flex-wrap gap-2">
                  {x.options.map((o) => (
                    <button key={o.v} type="button" aria-pressed={ch[x.key] === o.v} onClick={() => setCh({ ...ch, [x.key]: o.v })}
                      className={`min-h-9 rounded-full px-3.5 text-[13px] font-semibold transition-all ${ch[x.key] === o.v ? 'bg-navy text-ivory' : 'bg-ivory text-charcoal/70 ring-1 ring-charcoal/10 hover:ring-charcoal/30'}`}>{o.l}</button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          <div ref={resRef} className="lg:sticky lg:top-24 lg:self-start">
            <div className="overflow-hidden rounded-[20px] bg-[linear-gradient(135deg,#0B1F3F,#163261)] px-5 pb-7 pt-4 text-white shadow-lift" aria-live="polite">
              <p className="text-[13px] font-semibold text-[#E8D5A8]">{res.headline.label}</p>
              <p className="mt-1 text-[clamp(28px,3vw,36px)] font-extrabold leading-none" style={{ fontWeight: 800 }}><Big text={res.headline.value} /></p>
            </div>
            <div className="-mt-4 rounded-b-[20px] bg-white px-5 pb-4 pt-6 shadow-soft ring-1 ring-charcoal/5">
              <dl className="grid gap-1.5 text-[14px]">
                {res.rows.map((r) => (
                  <div key={r.label} className={`flex items-center justify-between gap-3 ${r.strong ? 'border-t hairline pt-1.5' : ''}`}>
                    <dt className={r.strong ? 'font-semibold' : 'text-charcoal/70'}>{r.label}</dt>
                    <dd className={`whitespace-nowrap ${r.strong ? 'font-bold text-navy' : 'font-semibold'}`}>{r.value}</dd>
                  </div>
                ))}
              </dl>
              {res.split && <div className="mt-3 border-t hairline pt-3"><Split a={res.split.a} b={res.split.b} /></div>}
              {res.note && <p className="mt-3 rounded-xl bg-sand px-3 py-2 text-[12.5px] leading-snug text-[#5E4A26]">{res.note}</p>}
              {c.cta && <div className="mt-3"><Btn to={c.cta.to} className="w-full !min-h-11">{c.cta.label}</Btn></div>}
            </div>
          </div>
        </div>
      </section>

      <div className={`fixed inset-x-3 bottom-3 z-40 transition-all duration-300 lg:hidden ${resVisible ? 'pointer-events-none translate-y-4 opacity-0' : 'opacity-100'}`} aria-hidden>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-navy px-4 py-3 text-white shadow-lift">
          <span className="text-[13px] font-semibold text-[#E8D5A8]">{res.headline.label}</span>
          <span className="whitespace-nowrap text-[20px] font-extrabold">{res.headline.value}</span>
        </div>
      </div>

      <section className="bg-white py-10">
        <div className="wrap grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <h2 className="flex items-center gap-2 text-[26px] font-bold"><Info className="size-5 text-gold-dark" />How it’s worked out</h2>
            <ul className="mt-4 grid gap-3 text-[16px] leading-relaxed text-charcoal/75">{c.how.map((h) => <li key={h}>— {h}</li>)}</ul>
            <p className="mt-5 text-[14px] text-charcoal/55">Results are estimates to help you plan. They are not an offer, approval or promise of returns.</p>
          </div>
          <div className="rounded-[22px] bg-ivory p-5 ring-1 ring-charcoal/5">
            <h2 className="px-1 font-sans text-[18px] font-bold" style={{ fontFamily: 'var(--font-sans)' }}>More {group.title.toLowerCase()}</h2>
            <ul className="mt-2">
              {related.map((r) => (
                <li key={r.id} className="border-t hairline first:border-t-0">
                  <Link to={r.id} className="group flex min-h-[52px] items-center justify-between gap-3 px-1 text-[15px] font-medium hover:text-navy">{r.title}<ChevronRight className="size-4 transition-transform group-hover:translate-x-1" /></Link>
                </li>
              ))}
            </ul>
            <Link to="calculators" className="mt-3 inline-flex min-h-11 items-center gap-2 px-1 text-[14px] font-semibold text-navy"><ArrowLeft className="size-4" />All calculators</Link>
          </div>
        </div>
      </section>
    </>
  );
}

export function CalculatorsPage() {
  return (
    <>
      <PageHero kicker="Calculators" title="Free financial calculators." intro="EMI, eligibility, part-payment, FD and SIP calculators. Move a slider or type a number and see your answer instantly." />
      <CalculatorHub heading={false} />
    </>
  );
}
