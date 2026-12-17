import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Search, Loader2, Mail, Phone, MapPin, Clock, ShieldCheck, ArrowLeft, Target, Eye, Compass } from 'lucide-react';
import { Btn, Notice, PageHero, PlaceholderTag, Reveal, SectionHead } from '../components/ui';
import { Frame, StillLife, GatewayLineArt } from '../components/Art';
import EmiCalculator from '../components/EmiCalculator';
import EligibilityChecker from '../components/EligibilityChecker';
import { Faq, Knowledge } from '../components/sections';
import { articles } from '../data/content';
import * as api from '../lib/api';
import { Link } from '../lib/router';

export function EmiPage() {
  return (
    <>
      <PageHero kicker="EMI calculator" title="How much will my EMI be?" intro="Move the sliders to see your monthly EMI, the total interest and the total amount you’ll pay back." />
      <section className="pb-14"><div className="wrap"><EmiCalculator /></div></section>
      <section className="band bg-white"><div className="wrap grid gap-10 lg:grid-cols-2">
        <SectionHead kicker="How it works" title="What makes up your EMI?" intro="Your EMI is the same amount every month. Part of it pays interest and the rest pays back the loan amount." />
        <div className="grid content-start gap-4 text-[16px] text-charcoal/75">
          <p>In the first few months, more of your EMI goes to interest. Later, more goes to paying back the loan itself.</p>
          <p>Your real EMI may be a little different because of the lender’s fees or your EMI date. The Key Fact Statement shows the exact amount.</p>
        </div>
      </div></section>
    </>
  );
}

export function EligibilityPage() {
  return (
    <>
      <PageHero kicker="Eligibility checker" title="Can I get a loan?" intro="Answer 6 quick questions for a rough idea. It does not affect your credit score." />
      <section className="pb-14"><div className="wrap max-w-4xl"><EligibilityChecker /></div></section>
    </>
  );
}

export function TrackPage() {
  const [id, setId] = useState(''); const [busy, setBusy] = useState(false); const [res, setRes] = useState(''); const [err, setErr] = useState('');
  return (
    <>
      <PageHero kicker="Application tracking" title="Where is my application?" intro="Enter your application number and the mobile number you applied with." />
      <section className="pb-14"><div className="wrap max-w-3xl">
        <form className="grid gap-5 rounded-[32px] bg-white p-6 shadow-lift md:p-10" noValidate onSubmit={async (e) => {
          e.preventDefault(); setRes('');
          if (id.trim().length < 6) { setErr('Enter your application number.'); return; }
          setErr(''); setBusy(true); const r = await api.trackApplication(id); setBusy(false); setRes(r.message);
        }}>
          <div><label className="label" htmlFor="tr-id">Application number</label><input id="tr-id" className="field uppercase" value={id} onChange={(e) => setId(e.target.value.toUpperCase())} aria-invalid={!!err} aria-describedby={err ? 'tr-err' : undefined} />{err && <p className="err" id="tr-err">{err}</p>}</div>
          <div><label className="label" htmlFor="tr-m">Registered mobile</label><input id="tr-m" className="field" inputMode="numeric" autoComplete="tel-national" /></div>
          <div><Btn type="submit" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <span className="inline-flex items-center gap-2"><Search className="size-4" />Track</span>}</Btn></div>
          {res && <Notice>{res} No status can be shown yet.</Notice>}
        </form>
      </div></section>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <PageHero kicker="About DigiKarz" title="Finance, considered." intro="DigiKarz, powered by Arham Money Advisory Services LLP, brings personal loans, business loans, loans against investments and credit cards together in one simple online place. We connect you with RBI-regulated lenders."
        art={<div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[32px] bg-navy shadow-lift"><GatewayLineArt className="w-[86%] text-gold/60" /></div>}>
        <Btn to="contact" variant="ghost">Talk to us</Btn>
      </PageHero>
      <section className="band bg-white"><div className="wrap grid gap-6 md:grid-cols-3">
        {[[Target, 'Our purpose', 'To make getting a loan simple, clear and respectful for people and businesses across India.'], [Eye, 'Our principle', 'We show you the lender, the cost and the terms up front. No hidden charges. No fake promises of approval.'], [Compass, 'Our role', 'We are an online platform that connects you with lenders. Banks and NBFCs make every loan decision.']].map(([I, t, d]: any) => (
          <Reveal key={t} className="rounded-[28px] bg-ivory p-8"><I className="size-7 text-gold-dark" strokeWidth={1.5} /><h2 className="mt-6 text-[24px] font-bold">{t}</h2><p className="mt-3 text-[16px] text-charcoal/70">{d}</p></Reveal>
        ))}
      </div></section>
      <section className="band"><div className="wrap">
        <div className="flex flex-wrap items-center gap-3"><h2 className="text-[clamp(26px,3vw,36px)] font-semibold">Company information</h2><PlaceholderTag>To be completed</PlaceholderTag></div>
        <dl className="mt-8 grid gap-x-10 divide-y divide-charcoal/10 rounded-[28px] bg-white px-8 shadow-soft md:grid-cols-2 md:divide-y-0">
          {([['Brand', 'DigiKarz'], ['Operated by', 'Arham Money Advisory Services LLP'], ['LLPIN', ''], ['Registered office', ''], ['Leadership team', ''], ['Lending partners and their RBI registration', '']] as const).map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-2 border-b hairline py-5"><dt className="font-semibold">{k}</dt><dd className={v ? 'font-semibold text-navy' : 'text-charcoal/50'}>{v || 'To be published'}</dd></div>)}
        </dl>
      </div></section>
    </>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(''); const [busy, setBusy] = useState(false); const [f, setF] = useState({ name: '', email: '', topic: '', msg: '' }); const [tried, setTried] = useState(false);
  const e = { name: f.name.trim().length < 2, email: !/^\S+@\S+\.\S+$/.test(f.email), topic: !f.topic, msg: f.msg.trim().length < 10 };
  const bad = Object.values(e).some(Boolean);
  return (
    <>
      <PageHero kicker="Contact us" title="We’re here to help." intro="Have a question about a loan, a card or your application? Write to us and we’ll get back to you." />
      <section className="pb-14"><div className="wrap grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div className="grid content-start gap-4">
          {[[Mail, 'Email', 'To be added'], [Phone, 'Helpline', 'To be added'], [Clock, 'Support hours', 'To be added'], [MapPin, 'Registered office', 'To be added']].map(([I, k, v]: any) => (
            <div key={k} className="flex items-center gap-4 rounded-[22px] bg-white p-5 shadow-soft"><span className="grid size-12 place-items-center rounded-2xl bg-ice"><I className="size-5 text-navy" /></span><div><p className="text-[13px] font-semibold text-charcoal/55">{k}</p><p className="font-semibold">{v}</p></div></div>
          ))}
          <Notice>For complaints, please use the <Link to="grievance" className="font-semibold underline">Grievance Redressal</Link> process.</Notice>
        </div>
        <form noValidate className="grid gap-5 rounded-[32px] bg-white p-6 shadow-lift md:p-10" onSubmit={async (ev) => { ev.preventDefault(); setTried(true); if (bad) return; setBusy(true); const r = await api.sendContact(f); setBusy(false); setSent(r.ok ? 'Thank you. We have your message and will reply by email.' : r.error); }}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="label" htmlFor="ct-n">Name</label><input id="ct-n" className="field" autoComplete="name" value={f.name} onChange={(x) => setF({ ...f, name: x.target.value })} aria-invalid={tried && e.name} />{tried && e.name && <p className="err">Enter your name.</p>}</div>
            <div><label className="label" htmlFor="ct-e">Email</label><input id="ct-e" type="email" className="field" autoComplete="email" value={f.email} onChange={(x) => setF({ ...f, email: x.target.value })} aria-invalid={tried && e.email} />{tried && e.email && <p className="err">Enter a valid email.</p>}</div>
          </div>
          <div><label className="label" htmlFor="ct-t">Topic</label><select id="ct-t" className="field" value={f.topic} onChange={(x) => setF({ ...f, topic: x.target.value })} aria-invalid={tried && e.topic}><option value="">Select</option><option>Personal loan</option><option>Business loan</option><option>Credit cards</option><option>My application</option><option>Partnership enquiry</option><option>Other</option></select>{tried && e.topic && <p className="err">Choose a topic.</p>}</div>
          <div><label className="label" htmlFor="ct-m">Message</label><textarea id="ct-m" rows={5} className="field" value={f.msg} onChange={(x) => setF({ ...f, msg: x.target.value })} aria-invalid={tried && e.msg} />{tried && e.msg && <p className="err">Please write at least 10 characters.</p>}</div>
          <p className="text-[13px] text-charcoal/55">Please don’t write your PAN, Aadhaar, card or bank account number here.</p>
          <div><Btn type="submit" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : 'Send message'}</Btn></div>
          {sent && <Notice>{sent}{sent.startsWith('Thank you') ? '' : ' Your message has not been sent.'}</Notice>}
        </form>
      </div></section>
    </>
  );
}

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login'); const [m, setM] = useState(''); const [name, setName] = useState(''); const [busy, setBusy] = useState(false); const [res, setRes] = useState(''); const [err, setErr] = useState('');
  return (
    <section className="relative grid min-h-[78vh] place-items-center overflow-hidden px-4 pt-28 pb-14">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_20%_30%,#EAF0F9,transparent_70%),radial-gradient(40%_40%_at_90%_80%,#F3EEE2,transparent_70%)]" aria-hidden />
      <GatewayLineArt className="pointer-events-none absolute bottom-0 left-1/2 w-[1000px] -translate-x-1/2 text-navy/[.06]" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass relative w-full max-w-md rounded-[32px] p-8 shadow-lift">
        <div className="grid grid-cols-2 rounded-full bg-ivory p-1" role="tablist">
          {(['login', 'register'] as const).map((x) => <button key={x} role="tab" aria-selected={mode === x} onClick={() => { setMode(x); setRes(''); }} className={`relative min-h-11 rounded-full text-[14px] font-semibold ${mode === x ? 'text-ivory' : 'text-charcoal/60'}`}>{mode === x && <motion.span layoutId="lg-tab" className="absolute inset-0 rounded-full bg-navy" />}<span className="relative">{x === 'login' ? 'Login' : 'Register'}</span></button>)}
        </div>
        <h1 className="mt-8 text-[30px] font-bold">{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1>
        <p className="mt-2 text-[15px] text-charcoal/65">{mode === 'login' ? 'Log in with your mobile number and an OTP.' : 'Sign up with your mobile number to save and track your applications.'}</p>
        <form className="mt-7 grid gap-5" noValidate onSubmit={async (e) => { e.preventDefault(); if (!/^[6-9]\d{9}$/.test(m)) { setErr('Enter a valid 10-digit mobile number.'); return; } if (mode === 'register' && name.trim().length < 2) { setErr('Enter your full name.'); return; } setErr(''); setBusy(true); const r = await api.login(m); setBusy(false); setRes(r.message); }}>
          {mode === 'register' && <div><label className="label" htmlFor="lg-n">Full name</label><input id="lg-n" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>}
          <div><label className="label" htmlFor="lg-m">Mobile number</label><div className="flex gap-2"><span className="field !w-auto flex items-center font-semibold text-charcoal/60">+91</span><input id="lg-m" className="field" inputMode="numeric" autoComplete="tel-national" value={m} onChange={(e) => setM(e.target.value.replace(/\D/g, '').slice(0, 10))} aria-invalid={!!err} /></div>{err && <p className="err">{err}</p>}</div>
          <Btn type="submit" disabled={busy} className="w-full">{busy ? <Loader2 className="size-4 animate-spin" /> : 'Send OTP'}</Btn>
          {res && <Notice>{res} You are not signed in.</Notice>}
          <p className="flex items-center gap-2 text-[13px] text-charcoal/55"><ShieldCheck className="size-4 text-sapphire" />We will never ask for your OTP on a phone call.</p>
        </form>
      </motion.div>
    </section>
  );
}

function LegalShell({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <>
      <PageHero kicker={kicker} title={title} intro="Draft for review. Our legal team will check this page and add company details before it goes live." />
      <section className="pb-14"><div className="wrap max-w-3xl"><article className="grid gap-8 rounded-[32px] bg-white p-7 text-[16px] leading-relaxed text-charcoal/80 shadow-soft md:p-12 [&_h2]:text-[24px] [&_h2]:font-semibold [&_h2]:text-charcoal [&_ul]:grid [&_ul]:gap-2 [&_ul]:pl-5 [&_ul]:list-disc">{children}</article></div></section>
    </>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell kicker="Privacy policy" title="How we handle your data.">
      <section><h2>What we collect</h2><p className="mt-3">The details you give us — like your name, phone, PAN, job, income and documents — and basic technical data needed to keep the site safe.</p></section>
      <section><h2>Why we use it</h2><ul className="mt-3"><li>To handle your application and share it with the lender, only with your permission.</li><li>To keep you updated about your application.</li><li>To follow the law and RBI rules.</li></ul></section>
      <section><h2>Your permission and rights</h2><p className="mt-3">We use your data only with your permission and only for the reason we tell you. You can ask to see, correct or delete it, or take back your permission, as allowed under the Digital Personal Data Protection Act, 2023 and RBI rules.</p></section>
      <section><h2>Security and storage</h2><p className="mt-3">Your data is protected and kept on servers in India, as RBI rules require. We never look at your phone’s contacts, photos or call logs.</p></section>
      <section><h2>Contact</h2><p className="mt-3">Data Protection Officer: name and email to be added.</p></section>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell kicker="Terms and conditions" title="Terms of use, in simple words.">
      <section><h2>What we do</h2><p className="mt-3">DigiKarz is a digital platform operated by Arham Money Advisory Services LLP. It connects you with RBI-regulated lenders. Where applicable, we act as their Lending Service Provider. We don’t lend money, we don’t approve loans, and your repayments never go into our account.</p></section>
      <section><h2>Approval is not guaranteed</h2><p className="mt-3">Eligibility results, EMI numbers and offers on this site are estimates. Only the lender decides approval, the amount, the rate and the terms.</p></section>
      <section><h2>Key Fact Statement</h2><p className="mt-3">Before you sign, the lender gives you a Key Fact Statement. It shows the yearly cost (APR), all fees, your EMI dates, the days you can cancel, and who to contact for complaints.</p></section>
      <section><h2>Fees</h2><p className="mt-3">All fees are listed in the KFS. You cannot be charged anything that isn’t in it.</p></section>
      <section><h2>Lending partners</h2><p className="mt-3">Our list of lenders, with their RBI registration, will be shown here.</p></section>
    </LegalShell>
  );
}

export function GrievancePage() {
  return (
    <LegalShell kicker="Grievance redressal" title="Have a complaint? Here’s what to do.">
      <section><h2>Step 1 — Customer support</h2><p className="mt-3">Write to our support team with your application number. Contact details to be added.</p></section>
      <section><h2>Step 2 — Our complaints officer</h2><dl className="mt-3 grid gap-2">{['Name', 'Email', 'Phone', 'Address'].map((k) => <div key={k} className="flex flex-wrap justify-between gap-2 border-b hairline pb-2"><dt className="font-semibold">{k}</dt><dd className="text-charcoal/50">To be added</dd></div>)}</dl></section>
      <section><h2>Step 3 — Lending partner</h2><p className="mt-3">You can also complain to the lender directly. Their contact is in your Key Fact Statement.</p></section>
      <section><h2>Step 4 — RBI Ombudsman</h2><p className="mt-3">If the bank or NBFC doesn’t solve your complaint in 30 days, or you’re unhappy with the answer, you can complain to the RBI Ombudsman at cms.rbi.org.in.</p></section>
    </LegalShell>
  );
}

export function ArticlePage({ id }: { id: string }) {
  const i = articles.findIndex((a) => a.id === id); const a = articles[i];
  return (
    <>
      <article className="pt-28 pb-10"><div className="wrap max-w-3xl">
        <Link to="home" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-navy"><ArrowLeft className="size-4" />Knowledge centre</Link>
        <p className="mt-6 text-[14px] font-bold text-gold-dark">{a.tag} · {a.mins} min read</p>
        <h1 className="mt-3 text-[clamp(26px,3vw,36px)] font-semibold">{a.title}</h1>
        <Frame label={`Editorial still life for ${a.title}`} ratio="400/260" className="mt-10 rounded-[30px]"><StillLife tone={a.tone} variant={i} /></Frame>
        <div className="mt-10 grid gap-6 text-[18px] leading-[1.75] text-charcoal/80">{a.body.map((p) => <p key={p}>{p}</p>)}</div>
        <p className="mt-10 text-[14px] text-charcoal/55">This is general information, not financial advice.</p>
      </div></article>
      <Knowledge />
    </>
  );
}

export function NotFound() {
  return (
    <section className="grid min-h-[80vh] place-items-center px-4 pt-32 text-center"><div>
      <p className="serif gold-text text-[120px] font-semibold leading-none">404</p>
      <h1 className="mt-4 text-[24px] font-bold">This page has moved on.</h1>
      <div className="mt-8"><Btn to="home">Return home</Btn></div>
    </div></section>
  );
}

export { Faq };
