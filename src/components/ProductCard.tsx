import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from '../lib/router';
import { CardFace } from './CreditCard';
import type { Card } from '../data/content';

/** Pastel themes: gradient background + check colour */
export const themes = {
  blue: { bg: 'bg-[linear-gradient(135deg,#EEF2FF_0%,#F7F8FF_55%,#FFFFFF_100%)]', ring: 'ring-[#C9D3F5]', check: 'bg-[#2F64C4]', glow: 'bg-[#2F64C4]/25' },
  pink: { bg: 'bg-[linear-gradient(135deg,#FBEFFF_0%,#FDF6FF_55%,#FFFFFF_100%)]', ring: 'ring-[#EBD2F3]', check: 'bg-[#7C3AED]', glow: 'bg-[#7C3AED]/20' },
  teal: { bg: 'bg-[linear-gradient(135deg,#E6F5F0_0%,#F3FBF8_55%,#FFFFFF_100%)]', ring: 'ring-[#C8E6DB]', check: 'bg-[#2F7D6B]', glow: 'bg-[#2F7D6B]/20' },
  sky: { bg: 'bg-[linear-gradient(135deg,#E6F6FD_0%,#F3FAFE_55%,#FFFFFF_100%)]', ring: 'ring-[#C6E5F3]', check: 'bg-[#475569]', glow: 'bg-[#0EA5E9]/20' },
  sand: { bg: 'bg-[linear-gradient(135deg,#FBF3E4_0%,#FDF9F1_55%,#FFFFFF_100%)]', ring: 'ring-[#EADBBE]', check: 'bg-[#A88A50]', glow: 'bg-[#C6A76D]/25' },
} as const;
export type Theme = keyof typeof themes;

/** A card standing upright, like an issuer's portrait card render */
export function PortraitCard({ finish, label, network }: { finish: Card['finish']; label: string; network: string }) {
  return (
    <div className="relative mx-auto aspect-[0.63] w-[62%] max-w-[150px] -rotate-[4deg] drop-shadow-[0_18px_22px_rgba(11,31,63,.28)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:-rotate-[1deg]">
      <div className="absolute left-1/2 top-1/2 w-[158.7%] -translate-x-1/2 -translate-y-1/2 rotate-90">
        <CardFace finish={finish} sub={label} network={network} />
      </div>
    </div>
  );
}

export function ProductCard({ theme, media, title, points, to, cta = 'Know More', secondary, note, tag, delay = 0, onMediaClick, mediaLabel, stack = false }: {
  theme: Theme; media: ReactNode; title: string; points: string[]; to: string; cta?: string;
  secondary?: ReactNode; note?: string; tag?: ReactNode; delay?: number; onMediaClick?: () => void; mediaLabel?: string; stack?: boolean;
}) {
  const t = themes[theme];
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: .6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`group relative overflow-hidden rounded-[26px] p-5 ring-1 transition-shadow duration-300 hover:shadow-lift ${stack ? 'flex h-full flex-col gap-4' : 'grid h-full items-center gap-5 sm:grid-cols-[38%_1fr] sm:p-7'} ${t.bg} ${t.ring}`}
    >
      {/* faint grid pattern like a product studio backdrop */}
      <div className={`pointer-events-none absolute opacity-60 ${stack ? 'inset-x-0 top-0 h-[46%]' : 'inset-y-0 left-0 w-[45%]'} [background-image:linear-gradient(rgba(11,31,63,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(11,31,63,.05)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(70%_70%_at_50%_50%,#000,transparent)]`} aria-hidden />
      <div className={`relative grid place-items-center ${stack ? 'pt-3 pb-5' : 'py-2'}`}>
        <div className={`pointer-events-none absolute size-40 rounded-full blur-3xl ${t.glow}`} aria-hidden />
        {onMediaClick
          ? <button type="button" onClick={onMediaClick} aria-label={mediaLabel} className={`group/m relative w-full cursor-zoom-in ${stack ? 'max-w-[300px]' : 'max-w-[240px]'}`}>{media}<span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-navy/90 px-3 py-1 text-[12px] font-semibold text-white opacity-90 shadow transition-opacity group-hover/m:opacity-100">Tap to view &amp; slide</span></button>
          : <div className={`relative w-full ${stack ? 'max-w-[300px]' : 'max-w-[240px]'}`}>{media}</div>}
      </div>
      <div className={`relative ${stack ? 'flex flex-1 flex-col' : ''}`}>
        {tag && <div className="mb-2">{tag}</div>}
        <h3 className="font-sans text-[clamp(20px,1.9vw,25px)] font-bold leading-tight text-charcoal" style={{ fontFamily: 'var(--font-sans)' }}>{title}</h3>
        <ul className="mt-4 grid gap-3">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3 text-[15.5px] font-medium leading-snug text-charcoal/85">
              <span className={`mt-[1px] grid size-6 flex-none place-items-center rounded-full ${t.check}`}><Check className="size-3.5 text-white" strokeWidth={3} aria-hidden /></span>
              {p}
            </li>
          ))}
        </ul>
        {note && <p className="mt-3 text-[13px] text-charcoal/60">{note}</p>}
        <div className={`flex flex-wrap items-center gap-2 ${stack ? 'mt-auto pt-5' : 'mt-5'}`}>
          <Link to={to} className="inline-flex min-h-12 items-center rounded-full bg-[#15181D] px-7 text-[15px] font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-navy">{cta}</Link>
          {secondary}
        </div>
      </div>
    </motion.article>
  );
}

/** Medium image tile for scene artwork */
export const SceneTile = ({ children }: { children: ReactNode }) => (
  <div className="aspect-[4/3] w-full overflow-hidden rounded-[18px] shadow-[0_18px_30px_-16px_rgba(11,31,63,.35)] ring-1 ring-white transition-transform duration-500 group-hover:-translate-y-1">{children}</div>
);
