import { AnimatePresence, animate, motion, useMotionValue, useTransform, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { X, Heart, Star, RotateCcw, Scale, Info, Sparkles, ShoppingBag, Plane, Utensils, Fuel, Smartphone, ChevronLeft } from 'lucide-react';
import { ISSUER, type Card, type CardCategory } from '../data/content';
import { CardFace } from './CreditCard';
import { PlaceholderTag, SectionHead } from './ui';
import { Link } from '../lib/router';

type Verdict = 'skip' | 'like' | 'top';
type Swipe = { card: Card; v: Verdict };

/** What the user spends on → which card type fits */
const tastes: { id: string; label: string; I: typeof Fuel; fits: CardCategory[] }[] = [
  { id: 'bills', label: 'Bills, fuel & groceries', I: Fuel, fits: ['Fuel', 'Cashback', 'Rewards'] },
  { id: 'dining', label: 'Food delivery & movies', I: Utensils, fits: ['Co-branded', 'Premium'] },
  { id: 'travel', label: 'Travel & lounges', I: Plane, fits: ['Travel', 'Premium'] },
  { id: 'shopping', label: 'Online shopping', I: ShoppingBag, fits: ['Cashback', 'Co-branded'] },
  { id: 'upi', label: 'UPI payments', I: Smartphone, fits: ['Digital & UPI'] },
];

const scene: Record<CardCategory, string> = {
  Cashback: 'bg-[radial-gradient(90%_80%_at_30%_20%,#2F64C4,#0B1F3F)]',
  Rewards: 'bg-[radial-gradient(90%_80%_at_30%_20%,#2F7D6B,#0E2F28)]',
  Premium: 'bg-[radial-gradient(90%_80%_at_30%_20%,#C6A76D,#3B2E16)]',
  Travel: 'bg-[radial-gradient(90%_80%_at_30%_20%,#4C9BE0,#0B2A55)]',
  Fuel: 'bg-[radial-gradient(90%_80%_at_30%_20%,#F27A1A,#5A2406)]',
  'Co-branded': 'bg-[radial-gradient(90%_80%_at_30%_20%,#7C3AED,#1E1035)]',
  'Digital & UPI': 'bg-[radial-gradient(90%_80%_at_30%_20%,#5B6CFF,#121A4A)]',
  Business: 'bg-[radial-gradient(90%_80%_at_30%_20%,#3E9A86,#0E2F28)]',
};

function Profile({ card, flipped, fit }: { card: Card; flipped?: boolean; fit?: boolean }) {
  return (
    <div className="relative h-full overflow-hidden rounded-[26px] bg-white shadow-[0_24px_60px_-24px_rgba(11,31,63,.55)] ring-1 ring-charcoal/5">
      {!flipped ? (
        <div className="flex h-full flex-col">
          <div className={`relative grid h-[56%] place-items-center overflow-hidden ${scene[card.category]}`}>
            <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,.35)_1px,transparent_1px)] [background-size:16px_16px]" />
            <div className="pointer-events-none w-[74%] -rotate-[8deg] drop-shadow-[0_20px_24px_rgba(0,0,0,.45)]"><CardFace finish={card.finish} sub={card.name} network={card.network} /></div>
            {fit && <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-bold text-navy shadow"><Sparkles className="size-3.5 text-gold-dark" />Fits your spending</span>}
          </div>
          <div className="flex flex-1 flex-col p-5">
            <div className="flex items-center justify-between gap-2"><p className="text-[13px] font-bold text-gold-dark">{ISSUER} · {card.category}</p>{card.fee && <span className="text-[12px] font-semibold text-charcoal/55">{card.fee.startsWith('₹') ? `Fee ${card.fee.split(' ')[0]}` : 'Lifetime free offer'}</span>}</div>
            <h3 className="mt-1 font-sans text-[24px] font-bold leading-tight" style={{ fontFamily: 'var(--font-sans)' }}>{card.name}</h3>
            <p className="mt-1 text-[14.5px] text-charcoal/65">{card.tagline}</p>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-3">{card.benefitThemes.slice(0, 3).map((b) => <span key={b} className="rounded-full bg-ice px-2.5 py-1 text-[12px] font-semibold text-navy">{b}</span>)}</div>
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col bg-[linear-gradient(160deg,#0B1F3F,#163261)] p-6 text-white">
          <p className="text-[13px] font-bold text-gold">{ISSUER} · {card.category}</p>
          <h3 className="mt-1 font-sans text-[24px] font-bold" style={{ fontFamily: 'var(--font-sans)' }}>{card.name}</h3>
          <p className="mt-4 text-[13px] font-semibold text-[#E8D5A8]">Key benefits</p>
          <ul className="mt-2 grid gap-2">{card.benefitThemes.map((b) => <li key={b} className="flex items-center gap-2 text-[15px]"><span className="size-1.5 rounded-full bg-gold" />{b}</li>)}</ul>
          <p className="mt-4 text-[13px] font-semibold text-[#E8D5A8]">Check before applying</p>
          <p className="mt-1 text-[14px] text-white/80">Joining and annual fee, interest on unpaid bills, and the bank’s MITC.</p>
          <p className="mt-auto text-[12px] text-white/55">Summary from HDFC Bank’s website. Approval at HDFC Bank’s sole discretion.</p>
        </div>
      )}
    </div>
  );
}

function TopCard({ card, fit, onDecide, flingRef }: { card: Card; fit: boolean; onDecide: (v: Verdict) => void; flingRef: MutableRefObject<((v: Verdict) => void) | null> }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-16, 16]);
  const skipOp = useTransform(x, [-130, -30], [1, 0]);
  const likeOp = useTransform(x, [30, 130], [0, 1]);
  const topOp = useTransform(y, [-130, -40], [1, 0]);
  const [flipped, setFlipped] = useState(false);
  const moved = useRef(false);
  const fling = (v: Verdict) => {
    if (reduce) { onDecide(v); return; }
    const to = v === 'top' ? { y: -720 } : { x: v === 'like' ? 620 : -620 };
    const a = 'x' in to ? animate(x, to.x!, { duration: .35, ease: 'easeIn' }) : animate(y, to.y!, { duration: .35, ease: 'easeIn' });
    a.then(() => onDecide(v));
  };
  flingRef.current = fling;
  return (
    <motion.div style={{ x, y, rotate }} drag dragSnapToOrigin dragElastic={0.75}
      initial={{ scale: .94, y: 14 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      onDragStart={() => { moved.current = true; }}
      onDragEnd={(_, i) => {
        setTimeout(() => { moved.current = false; }, 50);
        if (i.offset.y < -120 && Math.abs(i.offset.x) < 120) fling('top');
        else if (i.offset.x > 110 || i.velocity.x > 650) fling('like');
        else if (i.offset.x < -110 || i.velocity.x < -650) fling('skip');
      }}
      onClick={() => { if (!moved.current) setFlipped((f) => !f); }}
      className="absolute inset-0 z-10 cursor-grab touch-none active:cursor-grabbing"
      aria-label={`${card.name}. Swipe right to shortlist, left to skip, up for top pick. Tap for details.`}>
      <Profile card={card} flipped={flipped} fit={fit} />
      <motion.span style={{ opacity: skipOp }} className="pointer-events-none absolute right-6 top-8 rotate-12 rounded-xl border-4 border-[#E0563B] bg-white/85 px-3 py-1 text-[24px] font-black tracking-wide text-[#E0563B]">PASS</motion.span>
      <motion.span style={{ opacity: likeOp }} className="pointer-events-none absolute left-6 top-8 -rotate-12 rounded-xl border-4 border-[#2F7D6B] bg-white/85 px-3 py-1 text-[24px] font-black tracking-wide text-[#2F7D6B]">LOVE IT</motion.span>
      <motion.span style={{ opacity: topOp }} className="pointer-events-none absolute inset-x-0 bottom-24 mx-auto w-fit rounded-xl border-4 border-[#C6A76D] bg-white/90 px-3 py-1 text-[24px] font-black tracking-wide text-gold-dark">TOP PICK</motion.span>
      <span className="pointer-events-none absolute bottom-4 right-4 grid size-8 place-items-center rounded-full bg-white/90 text-navy shadow"><Info className="size-4" /></span>
    </motion.div>
  );
}

export default function CardPicker({ cards, onCompare }: { cards: Card[]; onCompare: (ids: string[]) => void }) {
  const [stage, setStage] = useState<'taste' | 'deck'>('taste');
  const [likes, setLikes] = useState<string[]>([]);
  const [i, setI] = useState(0);
  const [history, setHistory] = useState<Swipe[]>([]);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<Card | null>(null);
  const flingRef = useRef<((v: Verdict) => void) | null>(null);
  const done = i >= cards.length;
  const fitCats = tastes.filter((t) => likes.includes(t.id)).flatMap((t) => t.fits);
  const isFit = (c: Card) => fitCats.includes(c.category);
  const kept = history.filter((h) => h.v !== 'skip').sort((a, b) => (a.v === 'top' ? -1 : 0) - (b.v === 'top' ? -1 : 0));

  const decide = (v: Verdict) => {
    const card = cards[i];
    setHistory((h) => [...h, { card, v }]);
    setI((n) => n + 1); setBusy(false);
    if (v !== 'skip' && isFit(card)) setMatch(card);
  };
  const press = (v: Verdict) => { if (done || busy || match) return; setBusy(true); flingRef.current ? flingRef.current(v) : decide(v); };
  const undo = () => { if (!history.length || busy) return; setHistory((h) => h.slice(0, -1)); setI((n) => n - 1); setMatch(null); };
  const reset = () => { setI(0); setHistory([]); setMatch(null); setStage('taste'); };

  useEffect(() => { if (match) { const t = setTimeout(() => setMatch(null), 2600); return () => clearTimeout(t); } }, [match]);

  return (
    <section className="band bg-[linear-gradient(180deg,#F5F8FD,#FAF9F6)]" id="card-picker">
      <div className="wrap grid items-center gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <SectionHead kicker="Card match" title="Swipe to find your perfect card." intro="Tell us how you spend, then swipe. Right to like, left to pass, up for a top pick." />
          <ul className="grid gap-1.5 text-[14px] text-charcoal/70">
            <li><b className="text-charcoal">Phone:</b> swipe the card. Tap it to see details.</li>
            <li><b className="text-charcoal">Computer:</b> buttons, drag, or keys ← pass · → like · ↑ top pick · Backspace undo.</li>
          </ul>
          {kept.length > 0 && (
            <div className="mt-5">
              <p className="text-[14px] font-semibold">Your shortlist ({kept.length})</p>
              <div className="mt-2 flex flex-wrap gap-2">{kept.map(({ card, v }) => (
                <Link key={card.id} to={card.id} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold shadow-soft ring-1 ${v === 'top' ? 'bg-[#FBF3E4] text-gold-dark ring-gold/40' : 'bg-white text-navy ring-sapphire/20'}`}>{v === 'top' ? '★' : '♥'} {card.name}</Link>
              ))}</div>
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-[370px]" tabIndex={0} role="group" aria-label="Card picker"
          onKeyDown={(e) => {
            if (stage !== 'deck') return;
            if (e.key === 'ArrowRight') { e.preventDefault(); press('like'); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); press('skip'); }
            if (e.key === 'ArrowUp') { e.preventDefault(); press('top'); }
            if (e.key === 'Backspace') { e.preventDefault(); undo(); }
          }}>
          <div className="relative h-[470px]">
            {stage === 'taste' && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="absolute inset-0 flex flex-col rounded-[26px] bg-white p-6 shadow-[0_24px_60px_-24px_rgba(11,31,63,.45)] ring-1 ring-charcoal/5">
                <p className="text-[13px] font-bold text-gold-dark">Step 1 of 2</p>
                <h3 className="mt-1 font-sans text-[22px] font-bold" style={{ fontFamily: 'var(--font-sans)' }}>What do you spend on most?</h3>
                <p className="mt-1 text-[14px] text-charcoal/60">Pick one or more. We’ll flag the cards that fit.</p>
                <div className="mt-5 grid gap-2.5">
                  {tastes.map(({ id, label, I }) => {
                    const on = likes.includes(id);
                    return (
                      <button key={id} onClick={() => setLikes(on ? likes.filter((x) => x !== id) : [...likes, id])} aria-pressed={on}
                        className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-left text-[15px] font-semibold ring-1 transition-all ${on ? 'bg-navy text-ivory ring-navy' : 'bg-ivory text-charcoal ring-charcoal/10 hover:ring-charcoal/30'}`}>
                        <I className={`size-5 ${on ? 'text-gold' : 'text-sapphire'}`} />{label}{on && <Heart className="ml-auto size-4 fill-current text-gold" />}
                      </button>
                    );
                  })}
                </div>
                <button onClick={() => setStage('deck')} className="mt-auto inline-flex min-h-12 items-center justify-center rounded-full bg-gradient-to-br from-[#E8D5A8] via-gold to-[#A88A50] text-[15px] font-bold text-navy">{likes.length ? 'Start swiping' : 'Skip and start swiping'}</button>
              </motion.div>
            )}

            {stage === 'deck' && !done && cards.slice(i + 1, i + 3).reverse().map((c, j, arr) => {
              const depth = arr.length - j;
              return <div key={c.id} className="absolute inset-0 transition-transform duration-300" style={{ transform: `translateY(${depth * 12}px) scale(${1 - depth * .05})`, opacity: 1 - depth * .3 }}><Profile card={c} fit={isFit(c)} /></div>;
            })}
            {stage === 'deck' && !done && <TopCard key={cards[i].id} card={cards[i]} fit={isFit(cards[i])} onDecide={decide} flingRef={flingRef} />}

            {stage === 'deck' && done && (
              <motion.div initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 flex flex-col items-center justify-center rounded-[26px] bg-white p-6 text-center shadow-lift ring-1 ring-charcoal/5">
                <div className="grid size-16 place-items-center rounded-full bg-ice"><Heart className="size-8 fill-current text-navy" /></div>
                <p className="mt-3 text-[22px] font-bold">{kept.length ? `You liked ${kept.length} ${kept.length === 1 ? 'card' : 'cards'}` : 'No likes this time'}</p>
                <p className="mt-1 text-[14.5px] text-charcoal/65">{kept.length >= 2 ? 'Top picks first. Compare them side by side.' : kept.length === 1 ? 'Like one more to compare, or open this card.' : 'Try again with different choices.'}</p>
                <div className="mt-5 grid w-full gap-2">
                  {kept.length >= 2 && <button onClick={() => onCompare(kept.slice(0, 3).map((k) => k.card.id))} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy text-[15px] font-bold text-ivory"><Scale className="size-4" />Compare my matches</button>}
                  {kept.length === 1 && <Link to={kept[0].card.id} className="inline-flex min-h-12 items-center justify-center rounded-full bg-navy text-[15px] font-bold text-ivory">View {kept[0].card.name}</Link>}
                  <button onClick={reset} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-navy ring-1 ring-navy/20 hover:bg-ice"><RotateCcw className="size-4" />Start again</button>
                </div>
              </motion.div>
            )}

            {/* match moment */}
            <AnimatePresence>
              {match && (
                <motion.div key={match.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMatch(null)}
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center overflow-hidden rounded-[26px] bg-[#0B1F3F]/92 p-6 text-center text-white backdrop-blur-sm" role="status">
                  {[...Array(14)].map((_, k) => (
                    <motion.span key={k} className="absolute size-2 rounded-full" style={{ background: k % 2 ? '#C6A76D' : '#A9C3EA', left: '50%', top: '45%' }}
                      initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(k / 14 * 6.28) * 150, y: Math.sin(k / 14 * 6.28) * 150, opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
                  ))}
                  <motion.p initial={{ scale: .6, rotate: -6 }} animate={{ scale: 1, rotate: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                    className="font-sans text-[40px] font-black italic leading-none" style={{ fontFamily: 'var(--font-sans)' }}><span className="gold-text">Perfect match!</span></motion.p>
                  <p className="mt-3 max-w-[16rem] text-[15px] text-white/85">The {match.name} fits how you spend.</p>
                  <div className="mt-5 w-[62%] rotate-[-6deg] drop-shadow-[0_18px_24px_rgba(0,0,0,.5)]"><CardFace finish={match.finish} sub={match.name} network={match.network} /></div>
                  <div className="mt-6 flex gap-2">
                    <button onClick={() => setMatch(null)} className="min-h-11 rounded-full bg-white px-5 text-[14px] font-bold text-navy">Keep swiping</button>
                    <Link to={match.id} className="inline-flex min-h-11 items-center rounded-full px-5 text-[14px] font-semibold text-white ring-1 ring-white/40">View card</Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {stage === 'deck' && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <button onClick={undo} disabled={!history.length} aria-label="Undo last swipe" className="grid size-12 place-items-center rounded-full bg-white text-gold-dark shadow-soft ring-1 ring-charcoal/10 transition-transform hover:scale-105 disabled:opacity-35"><RotateCcw className="size-5" /></button>
              <button onClick={() => press('skip')} disabled={done} aria-label="Pass on this card" className="grid size-16 place-items-center rounded-full bg-white text-[#E0563B] shadow-soft ring-1 ring-charcoal/10 transition-transform hover:scale-105 disabled:opacity-35"><X className="size-8" strokeWidth={2.5} /></button>
              <button onClick={() => press('top')} disabled={done} aria-label="Top pick" className="grid size-12 place-items-center rounded-full bg-white text-sapphire shadow-soft ring-1 ring-charcoal/10 transition-transform hover:scale-105 disabled:opacity-35"><Star className="size-5 fill-current" /></button>
              <button onClick={() => press('like')} disabled={done} aria-label="Like this card" className="grid size-16 place-items-center rounded-full bg-navy text-white shadow-lift transition-transform hover:scale-105 disabled:opacity-35"><Heart className="size-7 fill-current" /></button>
            </div>
          )}
          {stage === 'deck' && <p className="mt-3 text-center text-[12.5px] text-charcoal/55">{done ? 'All cards seen' : `${i + 1} of ${cards.length}`} · <button onClick={() => setStage('taste')} className="inline-flex items-center gap-0.5 font-semibold text-sapphire"><ChevronLeft className="size-3.5" />Change my spending</button></p>}
        </div>
      </div>
    </section>
  );
}
