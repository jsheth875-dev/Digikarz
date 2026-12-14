import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { ISSUER, type Card } from '../data/content';

const finishes: Record<Card['finish'], { bg: string; ink: string; line: string }> = {
  navy: { bg: 'linear-gradient(135deg,#1E3D6E 0%,#0B1F3F 38%,#06142A 70%,#163261 100%)', ink: '#F1E3C2', line: 'rgba(198,167,109,.55)' },
  black: { bg: 'linear-gradient(135deg,#2A2F2D 0%,#121514 45%,#050606 75%,#242927 100%)', ink: '#E2CC98', line: 'rgba(198,167,109,.45)' },
  gold: { bg: 'linear-gradient(135deg,#EEDDB4 0%,#C6A76D 35%,#9C7E45 65%,#E2C98F 100%)', ink: '#2B2213', line: 'rgba(43,34,19,.28)' },
  pearl: { bg: 'linear-gradient(135deg,#FFFFFF 0%,#EEF2F7 40%,#DCE3EC 70%,#FAFAF7 100%)', ink: '#0B1F3F', line: 'rgba(11,31,63,.22)' },
  rose: { bg: 'linear-gradient(135deg,#F4DCD2 0%,#D9AE9C 40%,#B88371 70%,#EBCBBE 100%)', ink: '#3D2219', line: 'rgba(61,34,25,.25)' },
  orange: { bg: 'linear-gradient(135deg,#FFB067 0%,#F27A1A 40%,#C9560A 75%,#FF9A3D 100%)', ink: '#FFFFFF', line: 'rgba(255,255,255,.35)' },
  purple: { bg: 'linear-gradient(135deg,#8B5CF6 0%,#5B2BB5 40%,#33156E 75%,#7C3AED 100%)', ink: '#FFFFFF', line: 'rgba(255,255,255,.3)' },
  metal: { bg: 'linear-gradient(135deg,#5A5F66 0%,#2B2E33 30%,#16181B 60%,#4A4E55 85%,#1C1E21 100%)', ink: '#E6E8EB', line: 'rgba(230,232,235,.25)' },
  teal: { bg: 'linear-gradient(135deg,#4FB3A0 0%,#2F7D6B 40%,#164D41 75%,#3E9A86 100%)', ink: '#FFFFFF', line: 'rgba(255,255,255,.3)' },
  silver: { bg: 'linear-gradient(135deg,#F4F6F8 0%,#C9CED6 35%,#9AA2AE 65%,#E3E7EC 100%)', ink: '#1F2A37', line: 'rgba(31,42,55,.22)' },
  burgundy: { bg: 'linear-gradient(135deg,#8E2A43 0%,#5C1428 40%,#360A17 75%,#7A2038 100%)', ink: '#F3E3BC', line: 'rgba(243,227,188,.35)' },
  sky: { bg: 'linear-gradient(135deg,#7FB2F0 0%,#3D7BD6 40%,#1E4F9E 75%,#5D97E6 100%)', ink: '#FFFFFF', line: 'rgba(255,255,255,.3)' },
};

export function CardFace({ finish, label = ISSUER, sub = '', network = '', className = '' }: {
  finish: Card['finish']; label?: string; sub?: string; network?: string; className?: string;
}) {
  const f = finishes[finish];
  return (
    <div
      className={`sheen relative aspect-[1.586] w-full overflow-hidden rounded-[18px] ${className}`}
      style={{ background: f.bg, color: f.ink, boxShadow: '0 1px 0 rgba(255,255,255,.35) inset, 0 -1px 0 rgba(0,0,0,.25) inset, 0 30px 60px -20px rgba(6,20,42,.55), 0 12px 24px -12px rgba(0,0,0,.35)' }}
      role="img"
      aria-label={`${label} ${sub} — illustrative card design`}
    >
      {/* guilloché engraving */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 202" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 14 }).map((_, i) => (
          <ellipse key={i} cx="290" cy="20" rx={40 + i * 14} ry={26 + i * 10} fill="none" stroke={f.line} strokeWidth=".6" />
        ))}
        <text x="300" y="190" textAnchor="end" fontSize="120" fontFamily="Manrope, sans-serif" fill={f.line} opacity=".35">₹</text>
      </svg>
      <div className="absolute inset-0 flex flex-col justify-between p-[7%]">
        <div className="flex items-start justify-between">
          <span className="font-serif text-[clamp(14px,4.2cqw,20px)] font-semibold leading-none tracking-wide" style={{ fontSize: 'clamp(13px,1.4vw,19px)' }}>{label}</span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden opacity=".8">
            <path d="M8.5 7.5a6 6 0 0 1 0 9M12 5a9.5 9.5 0 0 1 0 14M15.5 2.5a13 13 0 0 1 0 19" strokeLinecap="round" />
          </svg>
        </div>
        <div className="h-[22%] w-[17%] rounded-[5px]" style={{ background: 'linear-gradient(135deg,#F5E3B5,#C6A76D 50%,#9C7E45)', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.18)' }}>
          <div className="h-full w-full rounded-[5px] bg-[repeating-linear-gradient(90deg,transparent_0_28%,rgba(0,0,0,.18)_28%_30%)]" />
        </div>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[clamp(9px,.9vw,12px)] tracking-[.22em] opacity-80">•••• •••• •••• ••••</p>
            <p className="mt-1 text-[clamp(9px,.85vw,11px)] opacity-70">{sub}</p>
          </div>
          {network && <span className="rounded-md px-1.5 py-0.5 text-[clamp(8px,.8vw,10px)] font-bold tracking-wide ring-1" style={{ boxShadow: `inset 0 0 0 1px ${f.line}` }}>{network}</span>}
        </div>
      </div>
    </div>
  );
}

/** Pointer-driven 3D tilt wrapper */
export function Tilt({ children, max = 14, className = '' }: { children: React.ReactNode; max?: number; className?: string }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0.5), my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [max, -max]), { stiffness: 160, damping: 18 });
  const ry = useSpring(useTransform(mx, [0, 1], [-max, max]), { stiffness: 160, damping: 18 });
  return (
    <div className={`[perspective:1200px] ${className}`}
      onPointerMove={(e) => {
        if (reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width); my.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => { mx.set(0.5); my.set(0.5); }}>
      <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}>{children}</motion.div>
    </div>
  );
}

/** Card with front/back that rotates on click/hover */
export function FlipCard({ card, flipped }: { card: Card; flipped: boolean }) {
  const f = finishes[card.finish];
  return (
    <div className="[perspective:1400px]">
      <motion.div className="relative [transform-style:preserve-3d]" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
        <div className="[backface-visibility:hidden]"><CardFace finish={card.finish} label={ISSUER} sub={card.name} network={card.network} /></div>
        <div className="absolute inset-0 overflow-hidden rounded-[18px] [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ background: f.bg, color: f.ink }}>
          <div className="mt-[9%] h-[17%] w-full bg-black/80" />
          <div className="mx-[7%] mt-[6%] flex h-[14%] items-center justify-end rounded bg-white/85 px-3 text-[11px] italic text-charcoal/50">Signature</div>
          <p className="absolute bottom-[8%] left-[7%] right-[7%] text-[clamp(9px,.85vw,11px)] leading-snug opacity-80">Illustrative design. Official card artwork from HDFC Bank to be added.</p>
        </div>
      </motion.div>
    </div>
  );
}
