import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Check, Scale, X, ArrowLeft } from 'lucide-react';
import { cards, CARD_SOURCE, HDFC_CARDS_URL, ISSUER, otherBusinessCards, type Card, type CardCategory } from '../data/content';
import { CardFace, FlipCard, Tilt } from '../components/CreditCard';
import { Btn, Notice, PageHero, PlaceholderTag, Reveal, SectionHead } from '../components/ui';
import { Link } from '../lib/router';
import { ProductCard, PortraitCard, type Theme } from '../components/ProductCard';
import EligibilityDetails from '../components/EligibilityDetails';
import LoanHero from '../components/LoanHero';
import CardPicker from '../components/CardPicker';
import CardViewer from '../components/CardViewer';
import { ProductImage } from '../components/PeopleArt';
import { Wallet, Plane, Scale as ScaleIc, Smartphone, Landmark, FileText, ShieldCheck, MapPin } from 'lucide-react';

const cardTheme: Record<CardCategory, Theme> = { Cashback: 'blue', Rewards: 'teal', Premium: 'sand', Travel: 'sky', Fuel: 'pink', 'Co-branded': 'pink', 'Digital & UPI': 'blue', Business: 'teal' };
const feeText = (c: Card) => c.inviteOnly && !c.fee ? 'Invite only' : c.fee ? (c.fee.startsWith('₹') ? `${c.fee} + GST` : c.fee) : 'As per HDFC Bank MITC';

const cats: ('All' | 'Popular' | CardCategory)[] = ['Popular', 'All', 'Cashback', 'Rewards', 'Premium', 'Travel', 'Fuel', 'Co-branded', 'Digital & UPI', 'Business'];
const rows: [string, (c: Card) => string][] = [
  ['Type', (c) => c.category],
  ['Joining / renewal fee', feeText],
  ['Renewal fee waiver', (c) => c.waiver || (c.inviteOnly ? 'Invite only' : 'As per MITC')],
  ['Key benefit 1', (c) => c.benefitThemes[0] || '—'],
  ['Key benefit 2', (c) => c.benefitThemes[1] || '—'],
  ['Key benefit 3', (c) => c.benefitThemes[2] || '—'],
  ['Network', (c) => c.network || 'As issued'],
];

export function CardsPage() {
  const [cat, setCat] = useState<(typeof cats)[number]>('Popular');
  const [compare, setCompare] = useState<string[]>([]);
  const [showCmp, setShowCmp] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const list = cards.filter((c) => cat === 'All' || (cat === 'Popular' ? c.popular : c.category === cat));
  const toggle = (id: string) => setCompare((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));
  const chosen = cards.filter((c) => compare.includes(c.id));

  return (
    <>
      <LoanHero
        title="Compare Credit Cards and Pick the One That Fits You"
        intro="Cashback, lifestyle, travel, shopping and RuPay cards in one place. Compare up to three side by side, then apply with the bank."
        more="Each card is issued by a bank, which decides approval, your credit limit and the benefits. Before you apply, read the bank’s Most Important Terms and Conditions (MITC) for all fees and charges."
        product="Credit Cards" formTitle="Find Your Card"
        formLine={<>Tell us who you are. We’ll help you <span className="text-sapphire">compare cards</span> that suit <span className="text-sapphire">how you spend</span></>}
        image={<ProductImage k="cards" alt="Shopper with shopping bags" />}
        phone={{ labels: ['Card type', 'Joining fee', 'Annual fee', 'Rewards', 'Lounge', 'MITC'], badge: 'Card from bank', partner: 'Issuing bank' }}
        features={[
          { I: Wallet, t: 'Cashback and rewards', s: 'On cards that offer them', tone: 'text-[#E0563B]' },
          { I: Plane, t: 'Travel and lifestyle', s: 'Lounges, dining and more', tone: 'text-[#2F7D6B]' },
          { I: ScaleIc, t: 'Compare side by side', s: 'Up to 3 cards at once', tone: 'text-sapphire' },
          { I: Smartphone, t: 'RuPay on UPI', s: 'Where the bank supports it', tone: 'text-navy' },
        ]}
        trust={[[Landmark, 'Bank-issued', 'cards only'], [FileText, 'MITC shown', 'before you apply'], [ShieldCheck, 'Your consent', 'at every step'], [MapPin, 'Data stored', 'in India']]}
        cta="Find My Card"
        onDone={() => setTimeout(() => document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' }), 900)}
        doneNote={<>Thanks! Card applications open once our bank partners are confirmed. For now, compare the sample cards below.</>}
      />

      <CardPicker cards={cards.filter((c) => c.popular)} onCompare={(ids) => { setCompare(ids); setShowCmp(true); }} />

      <section className="band pt-4" id="catalogue">
        <div className="wrap">
          <Notice><strong>{cards.length} HDFC Bank credit cards.</strong> DigiKarz is a channel partner of HDFC Bank. Card approval, credit limit and benefits are decided solely by HDFC Bank. {CARD_SOURCE}</Notice>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              {cats.map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)} className={`min-h-11 rounded-full px-4 text-[14px] font-semibold transition-all ${cat === c ? 'bg-navy text-ivory' : 'bg-white text-charcoal/70 ring-1 ring-charcoal/10 hover:ring-charcoal/30'}`}>{c}{c !== 'Popular' && <span className="ml-1.5 opacity-60">{c === 'All' ? cards.length : cards.filter((x) => x.category === c).length}</span>}</button>)}
            </div>
            <p className="text-[14px] text-charcoal/60">Select up to 3 to compare</p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c, i) => (
              <ProductCard stack key={c.id} theme={cardTheme[c.category]} delay={(i % 3) * 0.06} to={c.id} onMediaClick={() => setViewer(i)} mediaLabel={`Open ${c.name} in full-screen slider`}
                media={<div className="-rotate-[4deg] drop-shadow-[0_18px_22px_rgba(11,31,63,.3)] transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-0"><CardFace finish={c.finish} sub={c.name} network={c.network} /></div>}
                title={`${c.name}`} tag={<span className="inline-flex flex-wrap items-center gap-2"><span className="text-[13px] font-bold text-gold-dark">{ISSUER} · {c.category}</span>{c.popular && <span className="rounded-full bg-navy px-2 py-0.5 text-[11px] font-bold text-ivory">Popular</span>}{c.inviteOnly && <span className="rounded-full bg-[#2B2E33] px-2 py-0.5 text-[11px] font-bold text-white">Invite only</span>}</span>}
                points={c.benefitThemes.slice(0, 3)}
                note={`Fee: ${feeText(c)}${c.waiver ? ` · Waiver: ${c.waiver}` : ''}`}
                secondary={
                  <label className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-white/70 px-4 text-[14px] font-semibold ring-1 ${compare.includes(c.id) ? 'bg-ice text-navy ring-sapphire' : 'ring-charcoal/15'}`}>
                    <input type="checkbox" className="size-4 accent-[#0B1F3F]" checked={compare.includes(c.id)} onChange={() => toggle(c.id)} disabled={!compare.includes(c.id) && compare.length >= 3} />Compare
                  </label>
                } />
            ))}
          </div>
        </div>
      </section>

      <section className="pb-6"><div className="wrap"><p className="rounded-2xl bg-white p-4 text-[14px] text-charcoal/70 ring-1 ring-charcoal/10"><b className="text-charcoal">More HDFC Bank business cards:</b> {otherBusinessCards.join(' · ')}. <Link to="contact" className="font-semibold text-sapphire underline">Ask us</Link> for details.</p></div></section>

      <EligibilityDetails product="cards" title="Who can get a credit card" />

      <AnimatePresence>
        {viewer !== null && <CardViewer list={list} start={viewer} onClose={() => setViewer(null)} compare={compare} toggle={toggle} />}
      </AnimatePresence>

      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-3xl">
            <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-full px-5 py-3 shadow-lift">
              <span className="inline-flex items-center gap-2 text-[15px] font-semibold"><Scale className="size-4 text-gold-dark" />{compare.length} selected</span>
              <div className="flex gap-2">
                <button onClick={() => setCompare([])} className="min-h-11 rounded-full px-4 text-[14px] font-semibold text-charcoal/60 hover:bg-white">Clear</button>
                <Btn onClick={() => setShowCmp(true)} disabled={compare.length < 2} icon={false} className="!min-h-11">Compare now</Btn>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCmp && (
          <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-charcoal/40 p-3 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCmp(false)} role="dialog" aria-modal="true" aria-label="Card comparison">
            <motion.div initial={{ y: 30 }} animate={{ y: 0 }} className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-[30px] bg-ivory p-6 md:p-8" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-3"><h2 className="text-[28px] font-semibold">Compare cards</h2><button onClick={() => setShowCmp(false)} className="grid size-11 place-items-center rounded-full bg-white" aria-label="Close comparison"><X /></button></div>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[560px] table-fixed border-separate border-spacing-x-3 text-left text-[15px]">
                  <thead><tr><th className="w-40" />{chosen.map((c) => <th key={c.id} className="pb-4 align-bottom"><CardFace finish={c.finish} sub={c.name} network={c.network} /><p className="mt-3 font-sans text-[15px] font-bold leading-snug">{c.name}</p></th>)}</tr></thead>
                  <tbody>
                    {rows.map(([r, fn]) => (
                      <tr key={r}><th className="border-t hairline py-3 align-top text-[14px] font-semibold text-charcoal/60">{r}</th>
                        {chosen.map((c) => <td key={c.id} className="border-t hairline py-3 align-top text-[14.5px] text-charcoal/80">{fn(c)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-[13px] text-charcoal/55">{CARD_SOURCE}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function CardDetail({ card }: { card: Card }) {
  const [flip, setFlip] = useState(false);
  return (
    <>
      <section className="relative overflow-hidden pt-28 pb-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_75%_30%,#EAF0F9,transparent_70%)]" aria-hidden />
        <div className="wrap relative">
          <Link to="credit-cards" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-navy"><ArrowLeft className="size-4" />All credit cards</Link>
          <div className="mt-6 grid items-center gap-10 lg:grid-cols-2">
            <div>
              <div className="flex flex-wrap items-center gap-3"><p className="text-[14px] font-bold text-gold-dark">{ISSUER} · {card.category}</p>{card.inviteOnly && <span className="rounded-full bg-[#2B2E33] px-2.5 py-1 text-[12px] font-bold text-white">Invite only</span>}</div>
              <h1 className="mt-3 text-[clamp(26px,3vw,36px)] font-semibold">{card.name}</h1>
              <p className="mt-5 max-w-lg text-[18px] text-charcoal/70">{card.tagline}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={HDFC_CARDS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-navy px-6 text-[15px] font-semibold text-ivory shadow-[0_10px_30px_-10px_rgba(11,31,63,.6)]">Apply on HDFC Bank ↗</a>
                <Btn to="credit-cards" variant="ghost" icon={false}>Compare cards</Btn>
              </div>
            </div>
            <div>
              <Tilt max={12} className="mx-auto max-w-[480px]"><button className="block w-full" onClick={() => setFlip(!flip)} aria-label="Rotate card"><FlipCard card={card} flipped={flip} /></button></Tilt>
              <p className="mt-6 text-center text-[14px] text-charcoal/55">Tap the card to rotate it</p>
            </div>
          </div>
        </div>
      </section>
      <section className="band bg-white">
        <div className="wrap grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHead kicker="Key benefits" title="What you get." />
            <ul className="grid gap-3">{card.benefitThemes.map((b) => <li key={b} className="flex items-center gap-4 rounded-2xl bg-ivory p-4 text-[16px]"><Check className="size-5 text-sapphire" />{b}</li>)}</ul>
            <p className="mt-5 text-[14px] text-charcoal/60">Summary only. Full benefits, caps and conditions are on HDFC Bank’s website.</p>
          </div>
          <div>
            <SectionHead kicker="Fees and terms" title="Key facts." />
            <dl className="divide-y divide-charcoal/10 rounded-[24px] bg-ivory px-6">
              {([['Issuer', ISSUER], ['Joining / renewal fee', feeText(card)], ['Renewal fee waiver', card.waiver || (card.inviteOnly ? 'Invite only' : 'As per HDFC Bank MITC')], ['Network', card.network || 'As issued by HDFC Bank'], ['Interest and other charges', 'As per HDFC Bank MITC']] as const).map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2 py-4"><dt className="font-semibold">{k}</dt><dd className="text-right text-charcoal/75">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-5 text-[14px] text-charcoal/60">Fees are plus GST. Before applying, read HDFC Bank’s Most Important Terms and Conditions (MITC) on <a href={HDFC_CARDS_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-sapphire underline">hdfc.bank.in</a>.</p>
          </div>
        </div>
      </section>
      <Reveal className="wrap pb-14"><Notice>DigiKarz is a channel partner of HDFC Bank. Card approval, credit limit and benefits are at the sole discretion of HDFC Bank. {CARD_SOURCE}</Notice></Reveal>
    </>
  );
}
