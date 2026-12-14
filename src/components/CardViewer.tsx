import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Check, Scale, RotateCw } from 'lucide-react';
import { ISSUER, type Card } from '../data/content';
import { FlipCard } from './CreditCard';
import { PlaceholderTag } from './ui';
import { Link } from '../lib/router';

/** Full-screen card slider: swipe (phone), arrows/keys (desktop), tap card to flip. */
export default function CardViewer({ list, start, onClose, compare, toggle }: {
  list: Card[]; start: number; onClose: () => void; compare: string[]; toggle: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(start);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  const goTo = (n: number, smooth = true) => {
    const t = track.current; if (!t) return;
    const k = Math.max(0, Math.min(list.length - 1, n));
    t.scrollTo({ left: k * t.clientWidth, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    goTo(start, false);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(iRef.current + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(iRef.current - 1); }
    };
    addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; removeEventListener('keydown', onKey); };
  }, []);
  const iRef = useRef(i); iRef.current = i;

  const onScroll = () => { const t = track.current; if (t) setI(Math.round(t.scrollLeft / t.clientWidth)); };

  return (
    <motion.div className="fixed inset-0 z-[120] flex flex-col bg-[#06142A]/95 text-white backdrop-blur-md"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      role="dialog" aria-modal="true" aria-label="Credit card slider">
      {/* top bar */}
      <div className="flex items-center justify-between px-4 py-3 md:px-8 md:py-5">
        <p className="text-[14px] font-semibold text-white/70">{i + 1} / {list.length}</p>
        <div className="flex gap-1.5">{list.map((c, k) => <button key={c.id} onClick={() => goTo(k)} aria-label={`Show ${c.name}`} className="grid h-8 min-w-6 place-items-center"><span className={`block h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-gold' : 'w-1.5 bg-white/35'}`} /></button>)}</div>
        <button onClick={onClose} className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Close slider"><X className="size-5" /></button>
      </div>

      {/* slides: native swipe on touch */}
      <div ref={track} onScroll={onScroll} className="flex flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {list.map((c) => {
          const inCmp = compare.includes(c.id);
          return (
            <section key={c.id} className="flex w-full flex-none snap-center items-center justify-center overflow-y-auto px-5 pb-6 md:px-16" aria-label={c.name}>
              <div className="grid w-full max-w-[980px] items-center gap-6 md:grid-cols-[1.1fr_1fr] md:gap-12">
                <div className="mx-auto w-full max-w-[460px]">
                  <button className="block w-full" onClick={() => setFlipped((f) => ({ ...f, [c.id]: !f[c.id] }))} aria-label={`Flip ${c.name}`}>
                    <FlipCard card={c} flipped={!!flipped[c.id]} />
                  </button>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-[12.5px] text-white/55"><RotateCw className="size-3.5" />Tap the card to flip it</p>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2"><span className="text-[13px] font-bold text-gold">{ISSUER} · {c.category}</span>{c.inviteOnly && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold">Invite only</span>}</div>
                  <h2 className="mt-1 text-[clamp(26px,3vw,36px)] font-bold text-white">{c.name}</h2>
                  <p className="mt-2 text-[16px] text-white/75">{c.tagline}</p>
                  <ul className="mt-5 grid gap-2.5">
                    {c.benefitThemes.map((b) => <li key={b} className="flex items-center gap-3 text-[15.5px]"><span className="grid size-6 place-items-center rounded-full bg-gold/20"><Check className="size-3.5 text-gold" /></span>{b}</li>)}
                  </ul>
                  <p className="mt-4 text-[14px] text-white/80"><b className="text-[#E8D5A8]">Fee:</b> {c.inviteOnly && !c.fee ? 'Invite only' : c.fee ? (c.fee.startsWith('₹') ? `${c.fee} + GST` : c.fee) : 'As per HDFC Bank MITC'}{c.waiver ? ` · Waived if you ${c.waiver.toLowerCase()}` : ''}</p>
                  <p className="mt-1 text-[12px] text-white/50">Summary from HDFC Bank’s website. Card art is illustrative.</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Link to={c.id} onClick={onClose} className="inline-flex min-h-12 items-center rounded-full bg-gradient-to-br from-[#E8D5A8] via-gold to-[#A88A50] px-6 text-[15px] font-bold text-navy">View details</Link>
                    <button onClick={() => toggle(c.id)} disabled={!inCmp && compare.length >= 3}
                      className={`inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-[15px] font-semibold ring-1 transition-colors disabled:opacity-40 ${inCmp ? 'bg-white text-navy ring-white' : 'text-white ring-white/35 hover:bg-white/10'}`}>
                      <Scale className="size-4" />{inCmp ? 'Added to compare' : 'Add to compare'}
                    </button>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* prev / next */}
      <div className="flex items-center justify-center gap-4 pb-5 md:pb-8">
        <button onClick={() => goTo(i - 1)} disabled={i === 0} className="grid size-12 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30" aria-label="Previous card"><ChevronLeft className="size-6" /></button>
        <span className="text-[13px] text-white/55 md:hidden">Swipe left or right</span>
        <span className="hidden text-[13px] text-white/55 md:inline">Use ← → keys or the arrows</span>
        <button onClick={() => goTo(i + 1)} disabled={i === list.length - 1} className="grid size-12 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30" aria-label="Next card"><ChevronRight className="size-6" /></button>
      </div>
    </motion.div>
  );
}
