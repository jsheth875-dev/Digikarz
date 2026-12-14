import { motion, useReducedMotion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check, Plus, Layers, FileText, Smartphone, LockKeyhole, Headset, Radar, Landmark, ArrowRight, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Btn, Reveal, SectionHead, SplitHeading, PlaceholderTag, Notice, SwipeRow } from './ui';
import { CardFace, Tilt, FlipCard } from './CreditCard';
import { Frame, InteriorScene, TowersScene, PortfolioScene, SkylineLayer, StillLife } from './Art';
import HeroVisual from './HeroVisual';
import { ProductCard, SceneTile } from './ProductCard';
import { ProductImage } from './PeopleArt';
import EmiCalculator from './EmiCalculator';
import EligibilityChecker from './EligibilityChecker';
import { articles, cards, faqs, partnersPlaceholder } from '../data/content';
import { Link } from '../lib/router';

gsap.registerPlugin(ScrollTrigger);

/* ---------------- Hero ---------------- */
export function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-hidden pt-28 pb-8 md:pt-32 lg:pb-12">
      <div className="animated-gradient pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,#FAF9F6_0%,#EAF0F9_35%,#FAF9F6_55%,#F3EEE2_80%,#FAF9F6_100%)]" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ivory" aria-hidden />
      <div className="wrap relative grid items-center gap-6 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <motion.p initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8 }} className="mb-6 inline-flex items-center gap-3 rounded-full bg-white/70 px-4 py-2 text-[13px] font-semibold text-navy shadow-soft backdrop-blur">
            <span className="size-2 rounded-full bg-sapphire" />Personal loans · Business loans · Loans against investments · Credit cards
          </motion.p>
          <h1 className="text-[clamp(42px,6vw,78px)] font-semibold text-charcoal" aria-label="Your Ambitions. Our Financial Solutions.">
            {['Your Ambitions.', 'Our Financial', 'Solutions.'].map((line, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]" aria-hidden>
                <motion.span className={`block ${i > 0 ? 'text-navy' : ''}`} initial={reduce ? false : { y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1.2, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}>
                  {i === 2 ? <span className="gold-text">{line}</span> : line}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.6 }} className="mt-5 max-w-xl text-[18px] leading-relaxed text-charcoal/70">
            Personal loans, business loans, loans against your investments and credit cards. All in one place, all online.
          </motion.p>
          <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.75 }} className="mt-7 flex flex-wrap gap-3">
            <Btn to="personal-loan">Explore Loans</Btn>
            <Btn to="credit-cards" variant="ghost">Explore Credit Cards</Btn>
          </motion.div>
          <motion.p initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-5 max-w-md text-[13px] text-charcoal/55">
            Loans are given by RBI-regulated banks and NBFCs. They decide who gets approved.
          </motion.p>
        </div>
        <motion.div initial={reduce ? false : { opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, delay: .2, ease: [0.22, 1, 0.36, 1] }}>
          <HeroVisual />
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------- Products ---------------- */
export function Products() {
  const sec = (to: string, l: string) => <Link to={to} className="inline-flex min-h-12 items-center px-3 text-[14px] font-semibold text-navy underline decoration-gold underline-offset-4">{l}</Link>;
  return (
    <section className="band" id="products">
      <div className="wrap">
        <SectionHead kicker="Our products" title="Financial Solutions for Every Ambition" intro="Pick what you need. Apply online. A trusted lender takes it from there." />
        <SwipeRow label="Our products">{[
          <ProductCard theme="blue" delay={0} to="personal-loan" title="Personal Loan for every plan"
            media={<SceneTile><ProductImage k="personal" alt="Salaried professional working at her desk" /></SceneTile>}
            points={['Apply online in minutes', 'Pick an EMI plan that suits you', 'Less paperwork in many cases']}
            secondary={sec('eligibility', 'Check eligibility')} />,
          <ProductCard theme="pink" delay={0.06} to="loan-against-securities" title="Loan Against Shares, Mutual Funds & Insurance"
            media={<SceneTile><ProductImage k="securities" alt="Investor checking share and mutual fund charts" /></SceneTile>}
            points={['Get money without selling your investments', 'Your investments stay in your name', 'Pledge online with an OTP']}
            secondary={sec('apply-securities', 'Apply now')} />,
          <ProductCard theme="teal" delay={0.12} to="business-loan" title="Business Loan to grow faster"
            media={<SceneTile><ProductImage k="business" alt="Shop owner checking sales on a tablet" /></SceneTile>}
            points={['Money for day-to-day business costs', 'Money to expand or buy machines', 'Repay in a way that suits your cash flow']}
            secondary={sec('apply-business', 'Apply now')} />,
          <ProductCard theme="sky" delay={0.18} to="credit-cards" title="Credit Cards for every lifestyle"
            media={<SceneTile><ProductImage k="cards" alt="Shopper paying with a credit card" /></SceneTile>}
            points={['Cashback, travel, shopping and RuPay cards', 'Compare up to 3 cards side by side', 'Rewards on cards that offer them']}
            secondary={sec('credit-cards', 'Compare cards')} />
        ]}</SwipeRow>
      </div>
    </section>
  );
}

/* ---------------- Eligibility ---------------- */
export function EligibilitySection() {
  return (
    <section className="band relative overflow-hidden bg-ice/50" id="eligibility-check">
      <div className="pointer-events-none absolute -left-40 top-20 size-[520px] rounded-full bg-white/70 blur-3xl" aria-hidden />
      <div className="wrap relative grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHead kicker="Quick check" title="Can I get a loan? Find out in 2 minutes." intro="Answer 6 quick questions to get a rough idea. This does not affect your credit score." />
          <Reveal delay={.2}><Notice tone="ice">This is only a rough guide, not an approval. The lender makes the final decision.</Notice></Reveal>
        </div>
        <Reveal><EligibilityChecker /></Reveal>
      </div>
    </section>
  );
}

/* ---------------- EMI ---------------- */
export function EmiSection() {
  return (
    <section className="relative overflow-hidden py-10 md:py-12" id="emi">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_80%_40%,rgba(47,100,196,.12),transparent_70%),radial-gradient(40%_50%_at_10%_80%,rgba(198,167,109,.14),transparent_70%)]" aria-hidden />
      <div className="wrap relative mx-auto max-w-[1080px]">
        <SectionHead kicker="EMI calculator" title="How much will my EMI be?" intro="Move the sliders. Your EMI updates straight away." />
        <Reveal><EmiCalculator /></Reveal>
      </div>
    </section>
  );
}

/* ---------------- How it works (GSAP line draw) ---------------- */
const steps = [
  { n: '01', t: 'Choose a Product', d: 'Pick a loan or a credit card that fits your need.', I: Layers },
  { n: '02', t: 'Apply Online', d: 'Fill a simple form on your phone and upload your documents.', I: Smartphone },
  { n: '03', t: 'Lender Checks It', d: 'A bank or NBFC reviews your details and credit score.', I: Landmark },
  { n: '04', t: 'Get Your Money or Card', d: 'If approved, money comes to your bank or your card is sent to you.', I: FileText },
];

export function HowItWorks() {
  const root = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.hw-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 70%', end: 'bottom 60%', scrub: 0.6 } });
      gsap.fromTo('.hw-step', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 75%' } });
    }, root);
    return () => ctx.revert();
  }, [reduce]);
  return (
    <section className="band bg-navy text-ivory" id="how">
      <div className="wrap" ref={root}>
        <SectionHead dark kicker="How DigiKarz works" title="Get started in 4 simple steps." />
        <div className="relative">
          <div className="absolute left-[12%] right-[12%] top-[44px] hidden h-[2px] bg-white/10 lg:block" aria-hidden>
            <div className="hw-line h-full origin-left bg-gradient-to-r from-sapphire via-gold to-[#E8D5A8]" />
          </div>
          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ n, t, d, I }) => (
              <li key={n} className="hw-step relative text-center">
                <div className="relative mx-auto grid size-[88px] place-items-center rounded-[28px] bg-gradient-to-br from-[#24497F] to-[#06142A] shadow-[0_20px_40px_-15px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.25)] ring-1 ring-gold/40">
                  <div className="absolute inset-2 rounded-[22px] bg-gradient-to-br from-white/15 to-transparent" />
                  <I className="relative size-8 text-gold" strokeWidth={1.5} aria-hidden />
                </div>
                <p className="serif mt-6 text-[20px] text-gold">{n}</p>
                <h3 className="mx-auto mt-1 max-w-[16rem] text-[26px] font-semibold text-ivory">{t}</h3>
                <p className="mx-auto mt-3 max-w-[17rem] text-[15px] text-ivory/70">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Why choose (bento) ---------------- */
export function WhyBento() {
  const tiles = [
    { t: 'Everything online', d: 'Apply, upload documents and track your loan from your phone. No branch visits.', I: Smartphone, cls: 'min-h-[300px] lg:min-h-[380px] lg:col-span-2 lg:row-span-2 bg-navy text-ivory', big: true },
    { t: 'No hidden charges', d: 'See the lender’s name, interest rate and every fee before you say yes.', I: FileText, cls: 'bg-sand' },
    { t: 'Many options, one place', d: 'Loans and credit cards, side by side.', I: Layers, cls: 'bg-sky' },
    { t: 'Safe and secure', d: 'Your data is protected and used only with your permission.', I: LockKeyhole, cls: 'lg:col-span-2 bg-white' },
    { t: 'Help when you need it', d: 'Real people to answer your questions at every step.', I: Headset, cls: 'lg:col-span-2 bg-blush' },
    { t: 'Easy tracking', d: 'One application number. See every update.', I: Radar, cls: 'lg:col-span-2 bg-ice' },
  ];
  return (
    <section className="band" id="why">
      <div className="wrap">
        <SectionHead kicker="Why DigiKarz" title="Why people choose us." />
        <div className="flex flex-col gap-4 pb-6 lg:grid lg:auto-rows-[minmax(170px,auto)] lg:grid-cols-4 lg:pb-0">
          {tiles.map(({ t, d, I, cls, big }, i) => (
            <Reveal key={t} delay={i * 0.06} style={{ top: `calc(92px + ${i * 14}px)` }} className={`group relative min-h-[210px] overflow-hidden rounded-[28px] p-7 shadow-soft max-lg:sticky max-lg:shadow-[0_-10px_30px_-14px_rgba(11,31,63,.35)] ${cls}`}>
              {big && (
                <div className="pointer-events-none absolute inset-0" aria-hidden>
                  <div className="absolute right-[-8%] top-[6%] w-[62%] max-w-[360px] rotate-[-12deg] transition-transform duration-700 group-hover:rotate-[-8deg]"><CardFace finish="gold" sub="Design concept" /></div>
                  <div className="absolute right-[10%] top-[22%] w-[52%] max-w-[300px] rotate-[6deg] opacity-95 transition-transform duration-700 group-hover:rotate-[10deg]"><CardFace finish="navy" sub="Design concept" /></div>
                  <div className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-navy via-navy/90 to-transparent" />
                </div>
              )}
              <div className="relative flex h-full flex-col">
                <span className={`grid size-12 place-items-center rounded-2xl ${big ? 'bg-white/10 ring-1 ring-gold/40' : 'bg-white/80 shadow-soft'}`}><I className={`size-5 ${big ? 'text-gold' : 'text-navy'}`} aria-hidden /></span>
                <h3 className={`mt-auto pt-6 font-semibold ${big ? 'max-w-[14ch] text-[clamp(24px,2.4vw,30px)] text-ivory' : 'text-[26px]'}`}>{t}</h3>
                <p className={`mt-2 max-w-sm text-[15px] ${big ? 'text-ivory/75' : 'text-charcoal/70'}`}>{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Card marketplace teaser ---------------- */
export function CardShowcase() {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const pop = cards.filter((x) => x.popular);
  const c = pop[i];
  const short = (n: string) => n.replace(/ HDFC Bank| Credit Card/g, '');
  const nav = (d: number) => { setFlip(false); setI((i + d + pop.length) % pop.length); };
  return (
    <section className="band relative overflow-hidden bg-[linear-gradient(180deg,#FAF9F6,#F3EEE2)]" id="cards" onKeyDown={(e) => { if (e.key === 'ArrowRight') nav(1); if (e.key === 'ArrowLeft') nav(-1); }}>
      <div className="wrap grid gap-6 lg:grid-cols-2 lg:gap-x-10 lg:gap-y-0">
        <div className="lg:col-start-1 lg:row-start-1">
          <SectionHead kicker="HDFC Bank credit cards" title="Find the right credit card for you." intro="Popular HDFC Bank cards for cashback, rewards, travel, fuel and shopping. Compare them side by side." />
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Card categories">
            {pop.map((x, j) => (
              <button key={x.id} role="tab" aria-selected={i === j} onClick={() => { setFlip(false); setI(j); }} className={`min-h-10 rounded-full px-3.5 text-[13.5px] font-semibold transition-all ${i === j ? 'bg-navy text-ivory' : 'bg-white text-charcoal/70 ring-1 ring-charcoal/10 hover:ring-charcoal/30'}`}>{short(x.name)}</button>
            ))}
          </div>
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <Tilt max={10} className="mx-auto max-w-[460px]">
            <button className="block w-full text-left" onClick={() => setFlip(!flip)} aria-label={`Rotate ${c.name} to see the ${flip ? 'front' : 'back'}`}>
              <AnimatePresence mode="wait">
                <motion.div key={c.id} initial={{ opacity: 0, rotateY: -40, x: 40 }} animate={{ opacity: 1, rotateY: 0, x: 0 }} exit={{ opacity: 0, rotateY: 40, x: -40 }} transition={{ duration: .6, ease: [0.22, 1, 0.36, 1] }}>
                  <FlipCard card={c} flipped={flip} />
                </motion.div>
              </AnimatePresence>
            </button>
          </Tilt>
          <div className="mt-6 flex items-center justify-center gap-4">
            <button onClick={() => nav(-1)} className="grid size-12 place-items-center rounded-full bg-white shadow-soft hover:bg-ice" aria-label="Previous card"><ChevronLeft /></button>
            <span className="text-[14px] text-charcoal/60">Tap the card to rotate it</span>
            <button onClick={() => nav(1)} className="grid size-12 place-items-center rounded-full bg-white shadow-soft hover:bg-ice" aria-label="Next card"><ChevronRight /></button>
          </div>
        </div>
        <div className="lg:col-start-1 lg:row-start-2">
          <AnimatePresence mode="wait">
            <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="lg:mt-8">
              <p className="text-[13px] font-bold text-gold-dark">HDFC Bank · {c.category}</p><h3 className="mt-1 text-[26px] font-bold">{c.name}</h3>
              <p className="mt-2 text-[16px] text-charcoal/70">{c.tagline}</p>
              <ul className="mt-4 grid gap-1.5 text-[14.5px] text-charcoal/75">{c.benefitThemes.map((b) => <li key={b} className="flex items-start gap-2"><Check className="mt-0.5 size-4 flex-none text-sapphire" />{b}</li>)}</ul>
              <p className="mt-3 text-[13px] text-charcoal/55">Fee: {c.fee ? (c.fee.startsWith('₹') ? `${c.fee} + GST` : c.fee) : 'As per HDFC Bank MITC'}{c.waiver ? ` · Waived if you ${c.waiver.toLowerCase()}` : ''}</p>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex flex-wrap gap-3">
            <Btn to="credit-cards">Compare Cards</Btn>
            <Btn to={c.id} variant="ghost">View details</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Lifestyle banner ---------------- */
export function LifestyleBanner() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const far = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-30, 60]);
  const mid = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [40, -40]);
  const near = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [80, -60]);
  return (
    <section ref={ref} className="relative overflow-hidden bg-[linear-gradient(180deg,#173461_0%,#0B1F3F_45%,#06142A_100%)]" aria-label="Money That Moves You Forward">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_50%_at_70%_30%,rgba(232,213,168,.35),transparent_70%)]" aria-hidden />
      <div className="pointer-events-none absolute right-[6%] top-[8%] size-28 md:right-[18%] md:top-[14%] md:size-40 rounded-full bg-[radial-gradient(circle,#F3E3BC,#C6A76D_60%,transparent_70%)] opacity-70 blur-[2px]" aria-hidden />
      <motion.div style={{ y: far }} className="absolute inset-x-0 bottom-0 h-[70%]"><SkylineLayer layer="far" /></motion.div>
      <motion.div style={{ y: mid }} className="absolute inset-x-0 bottom-0 h-[62%]"><SkylineLayer layer="mid" /></motion.div>
      <motion.div style={{ y: near }} className="absolute inset-x-0 -bottom-6 h-[55%]"><SkylineLayer layer="near" /></motion.div>
      <div className="wrap relative flex min-h-[340px] flex-col justify-center py-12 md:min-h-[400px]">
        <SplitHeading text="Money That Moves You Forward." className="max-w-3xl text-[clamp(28px,3.4vw,40px)] font-semibold text-ivory" />
        <Reveal delay={.3} className="mt-8"><Btn to="eligibility" variant="gold">Discover Your Financial Possibilities</Btn></Reveal>
      </div>
    </section>
  );
}

/* ---------------- Partners ---------------- */
export function Partners() {
  const slots = Array.from({ length: partnersPlaceholder });
  return (
    <section className="band" id="partners">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead kicker="Lending partners" title="Our lending partners." intro="Only RBI-regulated banks and NBFCs we actually work with will be shown here." />
          <PlaceholderTag>Partners to be announced</PlaceholderTag>
        </div>
        <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max gap-5 [animation:marquee_40s_linear_infinite] motion-reduce:[animation:none]">
            {[...slots, ...slots].map((_, i) => (
              <div key={i} className="flex h-28 w-60 flex-none items-center justify-center gap-3 rounded-[22px] border border-dashed border-gold/40 bg-white/70 text-[14px] font-semibold text-charcoal/45" aria-hidden={i >= partnersPlaceholder}>
                <Landmark className="size-5 text-gold" aria-hidden />Partner logo slot
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Knowledge centre ---------------- */
export function Knowledge({ limit = 6 }: { limit?: number }) {
  const row = useRef<HTMLDivElement>(null);
  const scroll = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className="band bg-white" id="knowledge">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead kicker="Learn the basics" title="Simple guides before you borrow." />
          <div className="mb-5 flex gap-2">
            <button onClick={() => scroll(-1)} className="grid size-12 place-items-center rounded-full bg-ivory ring-1 ring-charcoal/10 hover:bg-ice" aria-label="Previous articles"><ChevronLeft /></button>
            <button onClick={() => scroll(1)} className="grid size-12 place-items-center rounded-full bg-ivory ring-1 ring-charcoal/10 hover:bg-ice" aria-label="Next articles"><ChevronRight /></button>
          </div>
        </div>
        <div ref={row} className="snap-row" tabIndex={0} aria-label="Articles" onKeyDown={(e) => { if (e.key === 'ArrowRight') scroll(1); if (e.key === 'ArrowLeft') scroll(-1); }}>
          {articles.slice(0, limit).map((a, i) => (
            <Link key={a.id} to={a.id} className="group block w-[min(360px,82vw)]">
              <div className="overflow-hidden rounded-[24px]">
                <Frame label={`Editorial still life for ${a.title}`} ratio="400/260" className="transition-transform duration-[1.1s] ease-out group-hover:scale-[1.05]"><StillLife tone={a.tone} variant={i} /></Frame>
              </div>
              <div className="mt-5 flex items-center gap-3 text-[13px] font-semibold text-gold-dark"><span>{a.tag}</span><span className="inline-flex items-center gap-1 text-charcoal/50"><Clock className="size-3.5" />{a.mins} min read</span></div>
              <h3 className="mt-2 text-[28px] font-semibold transition-colors group-hover:text-navy">{a.title}</h3>
              <span className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold text-navy">Read article<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
export function Faq() {
  const groups = Array.from(new Set(faqs.map((f) => f.group)));
  const [g, setG] = useState('All');
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const list = faqs.filter((f) => g === 'All' || f.group === g);
  const shown = all ? list : list.slice(0, 4);
  return (
    <section className="band" id="faq">
      <div className="wrap grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <SectionHead kicker="Questions" title="Common questions." />
          <div className="flex flex-wrap gap-2">
            {['All', ...groups].map((x) => (
              <button key={x} onClick={() => { setG(x); setOpen(null); setAll(false); }} aria-pressed={g === x} className={`min-h-9 rounded-full px-3.5 text-[13px] font-semibold transition-all ${g === x ? 'bg-navy text-ivory' : 'bg-white text-charcoal/70 ring-1 ring-charcoal/10'}`}>{x}</button>
            ))}
          </div>
        </div>
        <div className="grid content-start gap-2">
          {shown.map((f, i) => (
            <div key={f.q} className={`rounded-[16px] ring-1 ring-charcoal/5 transition-colors ${open === i ? 'bg-white shadow-soft' : 'bg-white/60'}`}>
              <h3 className="font-sans">
                <button className="flex min-h-12 w-full items-center justify-between gap-4 px-5 py-3 text-left text-[15.5px] font-semibold" aria-expanded={open === i} aria-controls={`faq-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                  <span>{f.q}</span>
                  <motion.span animate={{ rotate: open === i ? 45 : 0 }} className="grid size-8 flex-none place-items-center rounded-full bg-ice text-navy"><Plus className="size-4" /></motion.span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .4, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                    <p className="px-5 pb-4 text-[15px] leading-relaxed text-charcoal/70">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
          {list.length > 4 && (
            <button onClick={() => { setAll(!all); if (all) { setOpen(null); document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }}
              className="mt-1 inline-flex min-h-11 items-center justify-center gap-2 justify-self-start rounded-full px-4 text-[14px] font-bold text-navy ring-1 ring-navy/20 hover:bg-white" aria-expanded={all}>
              {all ? 'Show fewer questions' : `View all ${list.length} questions`}
              <ChevronRight className={`size-4 transition-transform ${all ? '-rotate-90' : 'rotate-90'}`} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
