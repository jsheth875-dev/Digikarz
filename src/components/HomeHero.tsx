import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Percent, Timer, User, Briefcase, LineChart, PieChart, ShieldCheck, CreditCard, Calculator, BadgeCheck } from 'lucide-react';
import { Btn } from './ui';
import { ProductImage } from './PeopleArt';
import { Link } from '../lib/router';

type Slide = { id: string; kicker: string; title: string; highlight: string; pill: string; cta: string; to: string; art: ReactNode };

const Tile = ({ children }: { children: ReactNode }) => (
  <div className="aspect-[4/3] w-full overflow-hidden rounded-[20px] shadow-[0_24px_50px_-20px_rgba(0,0,0,.6)] ring-1 ring-white/15">{children}</div>
);

const EmiArt = () => (
  <svg viewBox="0 0 220 170" className="w-full" aria-hidden>
    <defs>
      <linearGradient id="ea-g" x1="0" x2="1"><stop offset="0" stopColor="#E8D5A8" /><stop offset="1" stopColor="#A88A50" /></linearGradient>
    </defs>
    <path d="M30 140 A80 80 0 0 1 190 140" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="22" strokeLinecap="round" />
    <path d="M30 140 A80 80 0 0 1 150 70" fill="none" stroke="url(#ea-g)" strokeWidth="22" strokeLinecap="round" />
    <path d="M150 70 A80 80 0 0 1 190 140" fill="none" stroke="#4C7BC4" strokeWidth="22" strokeLinecap="round" />
    <line x1="110" y1="140" x2="158" y2="88" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    <circle cx="110" cy="140" r="9" fill="#fff" />
    <text x="110" y="34" textAnchor="middle" fill="#fff" fontSize="18" fontFamily="Manrope, sans-serif" fontWeight="700">₹ EMI</text>
  </svg>
);

const slides: Slide[] = [
  { id: 'pl', kicker: 'Personal Loan', title: 'Money for your plans,', highlight: 'applied for online', pill: 'Travel · Home · Studies · Medical', cta: 'Check eligibility', to: 'eligibility', art: <Tile><ProductImage k="personal" alt="Salaried professional at her desk" /></Tile> },
  { id: 'las', kicker: 'Loan Against Investments', title: 'Need money? Don’t sell', highlight: 'your shares or funds', pill: 'Shares · Mutual funds · Insurance', cta: 'Know more', to: 'loan-against-securities', art: <Tile><ProductImage k="securities" alt="Investor with market charts" /></Tile> },
  { id: 'bl', kicker: 'Business Loan', title: 'Grow your business', highlight: 'with the right loan', pill: 'Stock · Machines · Expansion', cta: 'Apply now', to: 'business-loan', art: <Tile><ProductImage k="business" alt="Shop owner with a tablet" /></Tile> },
  { id: 'cc', kicker: 'Credit Cards', title: 'Find a card that', highlight: 'suits how you spend', pill: 'Cashback · Travel · Shopping · RuPay', cta: 'Compare cards', to: 'credit-cards',
    art: <Tile><ProductImage k="cards" alt="Shopper paying by card" /></Tile> },
  { id: 'emi', kicker: 'EMI Calculator', title: 'Know your EMI', highlight: 'before you borrow', pill: 'Free · Instant · No sign-up', cta: 'Open calculators', to: 'calculators', art: <EmiArt /> },
];

function Slider() {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const go = (n: number) => { setDir(n > i || (i === slides.length - 1 && n === 0) ? 1 : -1); setI((n + slides.length) % slides.length); };
  const iRef = useRef(i); iRef.current = i;
  useEffect(() => {
    if (paused || reduce) return;
    const t = setInterval(() => { setDir(1); setI((iRef.current + 1) % slides.length); }, 5000);
    return () => clearInterval(t);
  }, [paused, reduce]);
  const s = slides[i];
  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }}
      role="region" aria-roledescription="carousel" aria-label="Featured products">
      <div className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#0B1F3F_0%,#163261_55%,#24497F_100%)] shadow-lift">
        <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-[#4C7BC4]/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-10 size-64 rounded-full bg-gold/20 blur-3xl" aria-hidden />
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={s.id} custom={dir}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: -40 * dir }}
            transition={{ duration: .45, ease: [0.22, 1, 0.36, 1] }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2}
            onDragEnd={(_, info) => { if (info.offset.x < -60) go(i + 1); else if (info.offset.x > 60) go(i - 1); }}
            className="relative grid min-h-[300px] cursor-grab items-center gap-5 p-6 active:cursor-grabbing sm:grid-cols-[1.1fr_1fr] md:p-8"
            aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}: ${s.kicker}`}>
            <div>
              <p className="text-[13px] font-bold text-gold">{s.kicker}</p>
              <p className="mt-2 text-[clamp(21px,2vw,27px)] font-bold leading-tight text-white">{s.title}<br /><span className="text-[#E8D5A8]">{s.highlight}</span></p>
              <span className="mt-4 inline-block -skew-x-12 bg-[#2F64C4] px-3 py-1.5 text-[13px] font-semibold text-white"><span className="inline-block skew-x-12">{s.pill}</span></span>
              <div className="mt-6">
                <Link to={s.to} className="inline-flex min-h-12 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-6 text-[15px] font-bold text-navy shadow-[0_10px_24px_-10px_rgba(0,0,0,.5)] transition-transform hover:-translate-y-0.5">{s.cta}<ChevronRight className="size-4" /></Link>
              </div>
            </div>
            <div className="mx-auto w-full max-w-[230px] select-none sm:max-w-none" draggable={false}>{s.art}</div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-4 flex items-center justify-center gap-1">
        <button onClick={() => go(i - 1)} className="mr-2 grid size-9 place-items-center rounded-full bg-white text-navy shadow-soft ring-1 ring-charcoal/10 hover:bg-ice" aria-label="Previous slide"><ChevronLeft className="size-4" /></button>
        <div className="flex gap-1" role="tablist" aria-label="Choose slide">
        {slides.map((x, j) => (
          <button key={x.id} role="tab" aria-selected={i === j} aria-label={`Show ${x.kicker}`} onClick={() => go(j)} className="grid h-8 min-w-8 place-items-center">
            <span className={`block h-2.5 rounded-full transition-all duration-300 ${i === j ? 'w-7 bg-navy' : 'w-2.5 bg-charcoal/25'}`} />
          </button>
        ))}
        </div>
        <button onClick={() => go(i + 1)} className="ml-2 grid size-9 place-items-center rounded-full bg-white text-navy shadow-soft ring-1 ring-charcoal/10 hover:bg-ice" aria-label="Next slide"><ChevronRight className="size-4" /></button>
      </div>
    </div>
  );
}

const quick = [
  { to: 'personal-loan', l: 'Personal Loan', I: User },
  { to: 'business-loan', l: 'Business Loan', I: Briefcase },
  { to: 'loan-against-securities', l: 'Loan Against Shares', I: LineChart },
  { to: 'loan-against-securities', l: 'Loan Against Mutual Funds', I: PieChart },
  { to: 'loan-against-securities', l: 'Loan Against Insurance', I: ShieldCheck },
  { to: 'credit-cards', l: 'Credit Cards', I: CreditCard },
  { to: 'calculators', l: 'Calculators', I: Calculator },
  { to: 'eligibility', l: 'Check Eligibility', I: BadgeCheck },
];

export default function HomeHero() {
  const reduce = useReducedMotion();
  return (
    <>
      <section className="relative overflow-hidden bg-white pt-32 pb-8 md:pt-36 lg:pb-10">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8 }}>
            <h1 aria-label="One simple platform for Loans and Credit Cards">
              <span className="block text-[clamp(28px,3.6vw,46px)] font-light leading-tight text-charcoal/80" style={{ fontWeight: 300 }}>One simple platform for</span>
              <span className="mt-1 block text-[clamp(34px,4.2vw,56px)] font-extrabold leading-[1.05] text-charcoal" style={{ fontWeight: 800 }}>Loans &amp; Credit Cards</span>
            </h1>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {[[Percent, 'All loans and cards', 'in one place'], [Timer, 'Quick, easy', 'and fully online']].map(([I, a, b]: any) => (
                <div key={a} className="flex items-center gap-4">
                  <span className="grid size-14 flex-none place-items-center rounded-full bg-[radial-gradient(circle_at_30%_30%,#F3E3BC,#C6A76D_60%,#8C6F3C)] shadow-[0_8px_20px_-8px_rgba(140,111,60,.7)]">
                    <span className="grid size-10 place-items-center rounded-full bg-white/90"><I className="size-5 text-navy" /></span>
                  </span>
                  <p className="text-[18px] leading-snug text-charcoal/85">{a}<br />{b}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn to="personal-loan">Explore Loans</Btn>
              <Btn to="credit-cards" variant="ghost">Explore Credit Cards</Btn>
            </div>
          </motion.div>
          <motion.div initial={reduce ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .9, delay: .1 }}>
            <Slider />
          </motion.div>
        </div>
      </section>

      <section className="border-b hairline bg-white pb-10" aria-labelledby="quick-h">
        <div className="wrap">
          <h2 id="quick-h" className="font-sans text-[22px] font-bold text-charcoal" style={{ fontFamily: 'var(--font-sans)' }}>Loans and Cards</h2>
          <ul className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] lg:grid lg:grid-cols-8 lg:gap-2 lg:overflow-visible">
            {quick.map(({ to, l, I }) => (
              <li key={l} className="w-[108px] flex-none snap-start lg:w-auto">
                <Link to={to} className="group flex flex-col items-center gap-3 rounded-2xl p-2 text-center">
                  <span className="grid size-[72px] place-items-center rounded-full bg-white shadow-soft ring-1 ring-charcoal/10 transition-all duration-300 group-hover:-translate-y-1 group-hover:ring-gold">
                    <I className="size-7 text-navy" strokeWidth={1.6} />
                  </span>
                  <span className="text-[14px] font-semibold leading-snug text-charcoal/85 group-hover:text-navy">{l}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
