import { motion, useReducedMotion } from 'framer-motion';
import { useState, type ReactNode } from 'react';
import { ArrowRight, Landmark, FileText, ShieldCheck, MapPin, type LucideIcon } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { prefill } from '../lib/prefill';

export type Feature = { I: LucideIcon; t: string; s: string; tone: string };

/** Phone mock-up showing the DigiKarz app offer screen (labels only — no invented rates) */
function PhoneMock({ product, labels = ['Amount', 'APR', 'Tenure', 'Fee', 'EMI', 'KFS'], badge = 'Offer from lender', partner = 'Lending partner' }: { product: string; labels?: string[]; badge?: string; partner?: string }) {
  return (
    <div className="relative mx-auto w-[190px]" aria-hidden>
      <div className="rounded-[30px] bg-[#0B1F3F] p-[7px] shadow-[0_30px_60px_-24px_rgba(11,31,63,.55)]">
        <div className="overflow-hidden rounded-[24px] bg-white">
          <div className="flex items-center justify-between px-3 pt-2 text-[8px] font-bold text-charcoal/70"><span>9:41</span><span className="h-1.5 w-10 rounded-full bg-charcoal/80" /><span>●●●</span></div>
          <div className="px-3 pb-3 pt-2">
            <p className="text-[10px] font-extrabold text-navy">Digi<span className="text-gold-dark">Karz</span></p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-ice p-1.5 text-[6.5px] text-charcoal/60">
              <span>Income<br /><b className="text-[7px] text-charcoal">₹ ••••</b></span><span>Work<br /><b className="text-[7px] text-charcoal">••••</b></span><span>City<br /><b className="text-[7px] text-charcoal">••••</b></span>
            </div>
            <div className="mt-2 rounded-xl p-2 ring-1 ring-charcoal/10">
              <span className="inline-block rounded bg-[#2F7D6B] px-1.5 py-0.5 text-[6.5px] font-bold text-white">{badge}</span>
              <div className="mt-1.5 flex items-center gap-1.5"><span className="grid size-5 place-items-center rounded bg-navy text-[7px] font-bold text-gold">L</span><span className="text-[8px] font-bold">{partner}</span></div>
              <div className="mt-2 grid grid-cols-3 gap-1 text-[6.5px] text-charcoal/55">
                {labels.map((x) => <span key={x}>{x}<br /><span className="mt-0.5 block h-1.5 w-8 rounded bg-charcoal/15" /></span>)}
              </div>
              <div className="mt-2.5 rounded-md bg-navy py-1.5 text-center text-[7.5px] font-bold text-white">Continue</div>
            </div>
            <div className="mt-2 rounded-xl p-2 ring-1 ring-charcoal/10"><span className="block h-1.5 w-16 rounded bg-charcoal/15" /><span className="mt-1.5 block h-1.5 w-24 rounded bg-charcoal/10" /></div>
            <p className="mt-2 text-center text-[6px] text-charcoal/45">{product} · sample screen</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoanHero({ title, intro, more, features, product, formTitle, formLine, applyTo, image, phone, trust, cta = 'Apply Now', onDone, doneNote }: {
  title: string; intro: string; more: string; features: Feature[]; product: string; formTitle: string; formLine: ReactNode; applyTo?: string; image: ReactNode;
  phone?: { labels: string[]; badge: string; partner: string }; trust?: [LucideIcon, string, string][]; cta?: string; onDone?: () => void; doneNote?: ReactNode;
}) {
  const { go } = useRouter();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(''); const [mobile, setMobile] = useState(''); const [agree, setAgree] = useState(true);
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);
  const errN = name.trim().length < 3 ? 'Enter your full name as on PAN.' : '';
  const errM = !/^[6-9]\d{9}$/.test(mobile) ? 'Enter a valid 10-digit mobile number.' : '';
  const errA = !agree ? 'Please accept the terms to continue.' : '';
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setTried(true);
    if (errN || errM || errA) return;
    prefill.name = name.trim(); prefill.mobile = mobile;
    if (onDone) { setDone(true); onDone(); return; }
    if (applyTo) go(applyTo);
  };

  return (
    <section className="relative overflow-hidden bg-[linear-gradient(180deg,#F5F8FD,#FAF9F6)] pt-28 pb-10 md:pt-32">
      <div className="wrap grid gap-8 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        {/* left */}
        <div>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-[clamp(26px,3vw,36px)] font-bold text-charcoal">{title}</motion.h1>
          <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-charcoal/75">
            {intro}{' '}
            {open ? <span>{more} </span> : null}
            <button onClick={() => setOpen(!open)} className="font-semibold text-sapphire hover:underline">{open ? 'Read less' : '…Read more'}</button>
          </p>

          <div className="mt-6 grid items-center gap-6 sm:grid-cols-[1fr_auto]">
            <ul className="grid gap-4">
              {features.map(({ I, t, s, tone }) => (
                <li key={t} className="flex items-center gap-3.5">
                  <span className={`grid size-12 flex-none place-items-center rounded-xl bg-white shadow-soft ring-1 ring-charcoal/5`}><I className={`size-5 ${tone}`} /></span>
                  <span><span className="block text-[16px] font-semibold text-charcoal">{t}</span><span className="block text-[14px] text-charcoal/60">{s}</span></span>
                </li>
              ))}
            </ul>
            <div className="relative hidden h-[300px] w-[330px] sm:block">
              <div className="absolute inset-x-6 bottom-0 top-10 rounded-full bg-[radial-gradient(circle,#DCE6F8,transparent_70%)]" aria-hidden />
              <div className="absolute left-0 top-2 z-10"><PhoneMock product={product} {...phone} /></div>
              <div className="absolute bottom-0 right-0 h-[150px] w-[180px] overflow-hidden rounded-[18px] shadow-lift ring-4 ring-white">{image}</div>
            </div>
          </div>

          {/* trust strip — facts true by design/regulation, no invented numbers */}
          <div className="mt-7 grid grid-cols-2 overflow-hidden rounded-[16px] bg-white ring-1 ring-[#C9D3F5] sm:grid-cols-4">
            {(trust || [[Landmark, 'RBI-regulated', 'lenders only'], [FileText, 'Key Fact Statement', 'before you sign'], [ShieldCheck, 'Your consent', 'at every step'], [MapPin, 'Data stored', 'in India']]).map(([I, a, b]: any, i) => (
              <div key={a} className={`flex items-center gap-2.5 px-4 py-3.5 ${i ? 'sm:border-l' : ''} ${i > 1 ? 'border-t sm:border-t-0' : ''} ${i % 2 ? 'border-l' : ''} border-[#E3E9F6]`}>
                <I className="size-5 flex-none text-navy" /><span className="text-[13px] leading-tight"><b className="block text-[14px] text-charcoal">{a}</b><span className="text-charcoal/60">{b}</span></span>
              </div>
            ))}
          </div>
        </div>

        {/* right: quick form */}
        <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .1 }}
          className="rounded-[24px] bg-[#0B1F3F] p-[5px] shadow-lift lg:sticky lg:top-24">
          <div className="px-5 pb-4 pt-4 text-center">
            <p className="flex items-center justify-center gap-2 text-[11px] font-bold tracking-wide text-[#E8D5A8]"><span className="h-px w-10 bg-gold/60" />◆ APPLY WITH DIGIKARZ ◆<span className="h-px w-10 bg-gold/60" /></p>
            <p className="mt-1.5 text-[22px] font-bold text-[#E8D5A8]">{formTitle}</p>
          </div>
          <form onSubmit={submit} noValidate className="rounded-[20px] bg-white p-5 md:p-6">
            <p className="text-center text-[16px] font-semibold leading-snug text-charcoal">{formLine}</p>
            <div className="mt-5 grid gap-4">
              <div>
                <label htmlFor="lh-name" className="sr-only">Full name (as on your PAN)</label>
                <input id="lh-name" className="field" placeholder="Full Name (as on your PAN)" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={tried && !!errN} />
                {tried && errN && <p className="err">{errN}</p>}
              </div>
              <div>
                <label htmlFor="lh-mob" className="sr-only">Mobile number</label>
                <div className="flex gap-2"><span className="field !w-auto flex items-center font-semibold text-charcoal/60">+91</span>
                  <input id="lh-mob" className="field" placeholder="Mobile Number" inputMode="numeric" autoComplete="tel-national" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))} aria-invalid={tried && !!errM} /></div>
                {tried && errM && <p className="err">{errM}</p>}
              </div>
              <button type="submit" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#15181D] text-[16px] font-bold text-white transition-colors hover:bg-navy">{cta} <ArrowRight className="size-4" /></button>
              {done && doneNote && <div role="status" className="rounded-xl bg-ice px-3 py-2.5 text-[13px] leading-snug text-navy ring-1 ring-sapphire/20">{doneNote}</div>}
              <label className="flex items-start gap-2.5 text-[12.5px] leading-snug text-charcoal/60">
                <input type="checkbox" className="mt-0.5 size-4 flex-none accent-[#2F64C4]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>By continuing, I agree to the <Link to="terms" className="text-sapphire underline">Terms of Use</Link> and <Link to="privacy" className="text-sapphire underline">Privacy Policy</Link>, and to be contacted about my application.</span>
              </label>
              {tried && errA && <p className="err -mt-2">{errA}</p>}
            </div>
            <p className="mt-3 text-center text-[12px] text-charcoal/50">No effect on your credit score to start.</p>
          </form>
        </motion.div>
      </div>
    </section>
  );
}
