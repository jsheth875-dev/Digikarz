import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { FileCheck2, Lightbulb, ReceiptText, Info } from 'lucide-react';
import { eligibility } from '../data/eligibility';
import { SectionHead } from './ui';

export default function EligibilityDetails({ product, title = 'Who can apply' }: { product: keyof typeof eligibility; title?: string }) {
  const e = eligibility[product];
  const [tab, setTab] = useState(e.profiles[0].id);
  const p = e.profiles.find((x) => x.id === tab)!;
  return (
    <section className="band bg-white" id="eligibility-details">
      <div className="wrap">
        <SectionHead kicker="Eligibility and documents" title={title} intro="Typical requirements across banks and NBFCs in India." />

        {e.profiles.length > 1 && (
          <div className="mb-4 inline-flex flex-wrap gap-1 rounded-full bg-ivory p-1 ring-1 ring-charcoal/10" role="tablist" aria-label="Choose your profile">
            {e.profiles.map((x) => (
              <button key={x.id} role="tab" aria-selected={tab === x.id} onClick={() => setTab(x.id)}
                className={`relative min-h-10 rounded-full px-4 text-[14px] font-semibold transition-colors ${tab === x.id ? 'text-ivory' : 'text-charcoal/70 hover:text-navy'}`}>
                {tab === x.id && <motion.span layoutId={`elig-${product}`} className="absolute inset-0 rounded-full bg-navy" />}
                <span className="relative">{x.label}</span>
              </button>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .3 }}
            className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="overflow-hidden rounded-[18px] ring-1 ring-charcoal/10">
              <table className="w-full text-left text-[15px]">
                <caption className="sr-only">{p.label} eligibility</caption>
                <thead className="bg-navy text-ivory">
                  <tr><th scope="col" className="w-[34%] px-4 py-3 text-[13px] font-semibold">Criteria</th><th scope="col" className="px-4 py-3 text-[13px] font-semibold">Typical requirement</th></tr>
                </thead>
                <tbody>
                  {p.rows.map((r, i) => (
                    <tr key={r.k} className={i % 2 ? 'bg-ivory/60' : 'bg-white'}>
                      <th scope="row" className="px-4 py-3 align-top text-[14px] font-semibold text-charcoal">{r.k}</th>
                      <td className="px-4 py-3 align-top text-charcoal/75">{r.v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="rounded-[18px] bg-[linear-gradient(135deg,#EEF2FF,#FFFFFF)] p-5 ring-1 ring-[#C9D3F5]">
              <h3 className="flex items-center gap-2 font-sans text-[17px] font-bold" style={{ fontFamily: 'var(--font-sans)' }}><FileCheck2 className="size-5 text-sapphire" />Documents you’ll need</h3>
              <ul className="mt-3 grid gap-2">
                {p.docs.map((d) => (
                  <li key={d} className="flex items-start gap-2.5 text-[14.5px] leading-snug text-charcoal/80">
                    <span className="mt-[7px] size-1.5 flex-none rounded-full bg-sapphire" aria-hidden />{d}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12.5px] text-charcoal/55">The lender confirms the final list.</p>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-[18px] bg-[linear-gradient(135deg,#E6F5F0,#FFFFFF)] p-5 ring-1 ring-[#C8E6DB]">
            <h3 className="flex items-center gap-2 font-sans text-[17px] font-bold" style={{ fontFamily: 'var(--font-sans)' }}><Lightbulb className="size-5 text-[#2F7D6B]" />How to improve your chances</h3>
            <ul className="mt-3 grid gap-2">
              {e.tips.map((t) => <li key={t} className="flex items-start gap-2.5 text-[14.5px] leading-snug text-charcoal/80"><span className="mt-[7px] size-1.5 flex-none rounded-full bg-[#2F7D6B]" aria-hidden />{t}</li>)}
            </ul>
          </div>
          <div className="rounded-[18px] bg-[linear-gradient(135deg,#FBF3E4,#FFFFFF)] p-5 ring-1 ring-[#EADBBE]">
            <h3 className="flex items-center gap-2 font-sans text-[17px] font-bold" style={{ fontFamily: 'var(--font-sans)' }}><ReceiptText className="size-5 text-gold-dark" />Fees and charges to check</h3>
            <ul className="mt-3 grid gap-2">
              {e.fees.map((t) => <li key={t} className="flex items-start gap-2.5 text-[14.5px] leading-snug text-charcoal/80"><span className="mt-[7px] size-1.5 flex-none rounded-full bg-gold" aria-hidden />{t}</li>)}
            </ul>
            <p className="mt-3 text-[12.5px] text-charcoal/55">Exact amounts are in the lender’s Key Fact Statement (or the card’s MITC).</p>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-[13px] text-charcoal/60"><Info className="mt-0.5 size-4 flex-none" />{e.note}</p>
      </div>
    </section>
  );
}
