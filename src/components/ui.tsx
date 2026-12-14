import { motion, useMotionValue, useSpring, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import { useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from '../lib/router';

type Variant = 'primary' | 'gold' | 'ghost' | 'light';
const styles: Record<Variant, string> = {
  primary: 'bg-navy text-ivory hover:bg-[#081830] shadow-[0_10px_30px_-10px_rgba(11,31,63,.6)]',
  gold: 'bg-gradient-to-br from-[#D9C08E] via-gold to-[#A88A50] text-charcoal shadow-[0_10px_30px_-12px_rgba(140,111,60,.7)]',
  ghost: 'bg-white/70 text-navy ring-1 ring-navy/15 hover:ring-navy/40 backdrop-blur',
  light: 'bg-ivory text-navy hover:bg-white',
};

/** Magnetic CTA: drifts toward the pointer, springs back. */
export function Magnetic({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 });
  return (
    <motion.span
      ref={ref}
      className={`inline-flex ${className}`}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== 'mouse' || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.25);
        y.set((e.clientY - r.top - r.height / 2) * 0.35);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </motion.span>
  );
}

export function Btn({ to, onClick, variant = 'primary', children, icon = true, type = 'button', className = '', disabled }: {
  to?: string; onClick?: () => void; variant?: Variant; children: ReactNode; icon?: boolean; type?: 'button' | 'submit'; className?: string; disabled?: boolean;
}) {
  const cls = `group relative inline-flex min-h-12 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-[15px] font-semibold tracking-[.01em] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`;
  const inner = (
    <>
      <span className="relative z-10">{children}</span>
      {icon && <ArrowUpRight className="relative z-10 size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />}
    </>
  );
  return (
    <Magnetic>
      {to ? <Link to={to} className={cls}>{inner}</Link> : <button type={type} onClick={onClick} className={cls} disabled={disabled}>{inner}</button>}
    </Magnetic>
  );
}

/** Scroll-triggered reveal */
export function Reveal({ children, delay = 0, y = 28, className = '', ...rest }: { children: ReactNode; delay?: number; y?: number; className?: string } & HTMLMotionProps<'div'>) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Word-by-word headline reveal */
export function SplitHeading({ text, className = '', as: Tag = 'h2', delay = 0 }: { text: string; className?: string; as?: 'h1' | 'h2'; delay?: number }) {
  const reduce = useReducedMotion();
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden>
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: '105%' }}
            whileInView={{ y: '0%' }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: delay + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
          >
            {w}{i < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

export function SectionHead({ kicker, title, intro, align = 'left', dark = false }: { kicker?: string; title: string; intro?: string; align?: 'left' | 'center'; dark?: boolean }) {
  return (
    <div className={`mb-5 ${align === 'center' ? 'mx-auto max-w-3xl text-center' : 'flex flex-1 flex-wrap items-end justify-between gap-x-8 gap-y-2'}`}>
      <div>
        {kicker && (
          <Reveal y={10}>
            <p className={`mb-1.5 inline-flex items-center gap-3 text-sm font-semibold ${dark ? 'text-gold' : 'text-gold-dark'}`}>
              <span className="h-px w-8 bg-gold" aria-hidden />{kicker}
            </p>
          </Reveal>
        )}
        <SplitHeading text={title} className={`text-[clamp(26px,3vw,36px)] font-bold ${dark ? 'text-ivory' : 'text-charcoal'}`} />
      </div>
      {intro && <Reveal delay={0.15}><p className={`max-w-md text-[15px] leading-relaxed ${dark ? 'text-ivory/75' : 'text-charcoal/65'}`}>{intro}</p></Reveal>}
    </div>
  );
}

export function PlaceholderTag({ children = 'Placeholder', dark = false }: { children?: ReactNode; dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${dark ? 'bg-white/15 text-ivory' : 'bg-sand text-gold-dark ring-1 ring-gold/30'}`}>
      <span className="size-1.5 rounded-full bg-gold" aria-hidden />{children}
    </span>
  );
}

export function Notice({ children, tone = 'gold' }: { children: ReactNode; tone?: 'gold' | 'ice' | 'rose' }) {
  const t = { gold: 'bg-sand ring-gold/30 text-[#5E4A26]', ice: 'bg-ice ring-sapphire/30 text-navy', rose: 'bg-blush ring-[#B4442E]/20 text-[#7A2E1E]' }[tone];
  return <div role="note" className={`rounded-2xl px-4 py-3 text-[14px] leading-relaxed ring-1 ${t}`}>{children}</div>;
}

export function PageHero({ kicker, title, intro, children, art }: { kicker: string; title: string; intro: string; children?: ReactNode; art?: ReactNode }) {
  return (
    <section className="relative overflow-hidden pt-28 pb-10 md:pt-32 md:pb-14">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_85%_10%,#EAF0F9_0%,transparent_60%),radial-gradient(50%_50%_at_0%_100%,#F3EEE2_0%,transparent_70%)]" aria-hidden />
      <div className="wrap relative grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Reveal y={10}><p className="mb-1.5 inline-flex items-center gap-3 text-sm font-semibold text-gold-dark"><span className="h-px w-8 bg-gold" />{kicker}</p></Reveal>
          <SplitHeading as="h1" text={title} className="text-[clamp(26px,3vw,36px)] font-bold text-charcoal" />
          <Reveal delay={0.2}><p className="mt-3 max-w-xl text-[16px] leading-relaxed text-charcoal/70">{intro}</p></Reveal>
          {children && <Reveal delay={0.3} className="mt-5 flex flex-wrap gap-3">{children}</Reveal>}
        </div>
        {art && <Reveal delay={0.2} className="relative mx-auto w-full max-w-[420px] lg:mr-0">{art}</Reveal>}
      </div>
    </section>
  );
}

/** Phone: sideways swipe carousel with dots. md and up: normal grid (gridClass). */
export function SwipeRow({ children, gridClass = 'md:grid md:grid-cols-2', label }: { children: ReactNode[]; gridClass?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const onScroll = () => {
    const el = ref.current; if (!el) return;
    const first = el.children[0] as HTMLElement | undefined; if (!first) return;
    const w = first.offsetWidth + 16;
    setActive(Math.min(children.length - 1, Math.round(el.scrollLeft / w)));
  };
  const goTo = (i: number) => {
    const el = ref.current; const c = el?.children[i] as HTMLElement | undefined;
    if (el && c) el.scrollTo({ left: c.offsetLeft - el.offsetLeft - 4, behavior: 'smooth' });
  };
  return (
    <div>
      <div ref={ref} onScroll={onScroll} role="region" aria-label={label} tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') goTo(Math.min(children.length - 1, active + 1)); if (e.key === 'ArrowLeft') goTo(Math.max(0, active - 1)); }}
        className={`-mx-[max(5vw,18px)] flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[max(5vw,18px)] px-[max(5vw,18px)] pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:gap-5 md:overflow-visible md:px-0 md:pb-0 ${gridClass}`}>
        {children.map((c, i) => <div key={i} className="w-[86%] flex-none snap-start md:w-auto">{c}</div>)}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1.5 md:hidden">
        {children.map((_, i) => (
          <button key={i} onClick={() => goTo(i)} aria-label={`Show item ${i + 1}`} className="grid h-7 min-w-7 place-items-center">
            <span className={`block h-2 rounded-full transition-all ${i === active ? 'w-6 bg-navy' : 'w-2 bg-charcoal/25'}`} />
          </button>
        ))}
      </div>
      <p className="mt-1 text-center text-[12.5px] text-charcoal/50 md:hidden">Swipe to see more</p>
    </div>
  );
}
