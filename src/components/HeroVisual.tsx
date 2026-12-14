import { motion, useMotionValue, useSpring, useTransform, useReducedMotion, useScroll, type MotionValue } from 'framer-motion';
import { useEffect } from 'react';
import { CardFace } from './CreditCard';

function useLayer(mx: MotionValue<number>, my: MotionValue<number>, depth: number) {
  const x = useSpring(useTransform(mx, [-1, 1], [-depth, depth]), { stiffness: 60, damping: 18 });
  const y = useSpring(useTransform(my, [-1, 1], [-depth, depth]), { stiffness: 60, damping: 18 });
  return { x, y };
}

/** Hero composition: colonnade, sapphire reflection floor, glass slabs, gold ring sculpture, floating cards. */
export default function HeroVisual() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0), my = useMotionValue(0);
  useEffect(() => {
    if (reduce) return;
    const on = (e: PointerEvent) => { mx.set((e.clientX / innerWidth) * 2 - 1); my.set((e.clientY / innerHeight) * 2 - 1); };
    addEventListener('pointermove', on);
    return () => removeEventListener('pointermove', on);
  }, [reduce]);
  const { scrollY } = useScroll();
  const scrollShift = useTransform(scrollY, [0, 800], [0, reduce ? 0 : 120]);

  const back = useLayer(mx, my, 8), mid = useLayer(mx, my, 18), front = useLayer(mx, my, 32);

  return (
    <div className="relative mx-auto aspect-[1/1] w-full max-w-[420px] select-none lg:max-w-[580px]" role="img" aria-label="Floating navy and champagne-gold cards over glass panels and an ivory colonnade">
      {/* architecture */}
      <motion.div style={{ ...back, y: scrollShift }} className="absolute inset-[4%_2%_18%]">
        <svg viewBox="0 0 500 420" className="h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="hv-col" x1="0" x2="1"><stop offset="0" stopColor="#EFE9DC" /><stop offset=".45" stopColor="#FFFFFF" /><stop offset="1" stopColor="#E2D9C6" /></linearGradient>
            <linearGradient id="hv-arch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EAF0F9" /><stop offset="1" stopColor="#FAF9F6" /></linearGradient>
          </defs>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${40 + i * 150} 0)`}>
              <path d="M0 420 V140 a60 60 0 0 1 120 0 V420" fill="url(#hv-arch)" />
              <path d="M0 420 V140 a60 60 0 0 1 120 0 V420" fill="none" stroke="#C6A76D" strokeOpacity=".5" />
            </g>
          ))}
          {[0, 1, 2, 3].map((i) => <rect key={i} x={22 + i * 150} y="60" width="36" height="360" fill="url(#hv-col)" />)}
          <rect x="10" y="44" width="480" height="16" fill="url(#hv-col)" />
          <line x1="10" y1="44" x2="490" y2="44" stroke="#C6A76D" strokeOpacity=".6" />
        </svg>
      </motion.div>

      {/* sapphire reflection floor */}
      <div className="absolute inset-x-0 bottom-0 h-[30%] rounded-[50%] bg-[radial-gradient(60%_60%_at_50%_30%,rgba(47,100,196,.28),rgba(11,31,63,.10)_45%,transparent_70%)] blur-xl" aria-hidden />

      {/* gold ring sculpture */}
      <motion.div style={mid} className="absolute right-[6%] top-[8%] w-[30%]">
        <div style={{ ['--r' as string]: '0deg', animation: reduce ? undefined : 'floaty 9s ease-in-out infinite' }}>
          <div className="aspect-square rounded-full" style={{ background: 'conic-gradient(from 210deg,#8C6F3C,#F3E3BC,#C6A76D,#7A5F31,#E8D5A8,#8C6F3C)', WebkitMask: 'radial-gradient(circle, transparent 54%, #000 55%)', mask: 'radial-gradient(circle, transparent 54%, #000 55%)', filter: 'drop-shadow(0 20px 30px rgba(140,111,60,.35))' }} />
        </div>
      </motion.div>

      {/* glass slabs */}
      <motion.div style={mid} className="absolute left-[4%] top-[20%] h-[46%] w-[34%] rounded-[28px] glass shadow-[0_30px_60px_-30px_rgba(11,31,63,.35)]">
        <div className="absolute inset-4 flex flex-col justify-end">
          <span className="serif text-[clamp(40px,7vw,88px)] leading-none text-navy/15">₹</span>
        </div>
      </motion.div>
      <motion.div style={front} className="absolute bottom-[14%] right-[10%] h-[22%] w-[36%] rounded-[24px] glass shadow-[0_30px_60px_-30px_rgba(11,31,63,.35)]" />

      {/* floating cards */}
      <motion.div style={front} className="absolute left-[18%] top-[30%] w-[58%]">
        <div style={{ ['--r' as string]: '-12deg', animation: reduce ? undefined : 'floaty 7s ease-in-out infinite' }}>
          <CardFace finish="navy" sub="Design concept" />
        </div>
      </motion.div>
      <motion.div style={mid} className="absolute left-[34%] top-[52%] w-[52%]">
        <div style={{ ['--r' as string]: '8deg', animation: reduce ? undefined : 'floaty 8.5s ease-in-out -2s infinite' }}>
          <CardFace finish="gold" sub="Design concept" />
        </div>
      </motion.div>

      {/* subtle rupee marks */}
      <motion.span style={back} className="serif absolute left-[62%] top-[12%] text-[44px] text-gold/40" aria-hidden>₹</motion.span>
      <motion.span style={front} className="serif absolute left-[6%] bottom-[16%] text-[32px] text-navy/20" aria-hidden>₹</motion.span>
    </div>
  );
}
