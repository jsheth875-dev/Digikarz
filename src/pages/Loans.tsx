import { Check, FileText, IdCard, Landmark, Receipt, Wallet, Building, TrendingUp, Plane, Home as HomeIc, GraduationCap, HeartPulse, Package, Factory, LineChart, PieChart, ShieldCheck, Lock, BadgeIndianRupee, Unlock } from 'lucide-react';
import { Btn, Reveal, SectionHead, Notice } from '../components/ui';
import { Frame } from '../components/Art';
import { ProductImage } from '../components/PeopleArt';
import EmiCalculator from '../components/EmiCalculator';
import EligibilityDetails from '../components/EligibilityDetails';
import LoanHero, { type Feature } from '../components/LoanHero';
import { Zap, Scale, Receipt as ReceiptIc, Smartphone as Phone, Wallet as WalletIc, Building2, CalendarClock, Upload, PiggyBank, Layers, KeyRound, Percent } from 'lucide-react';

const hero: Record<Kind, { title: string; intro: string; more: string; product: string; formTitle: string; formLine: React.ReactNode; features: Feature[] }> = {
  personal: {
    title: 'Personal Loans from RBI-Regulated Lenders, Applied for Online',
    intro: 'Apply once and see offers from our lending partners. You see the lender, the yearly cost (APR) and every fee before you say yes.',
    more: 'Use it for travel, a home makeover, studies, a wedding or medical bills. The lender checks your details and credit report, and if approved, sends the money straight to your bank account.',
    product: 'Personal Loan', formTitle: 'Personal Loan, Made Simple',
    formLine: <>Start in <span className="text-sapphire">2 minutes</span>. See your offer <span className="text-sapphire">before you decide</span></>,
    features: [
      { I: Zap, t: 'Quick online application', s: 'Takes just a few minutes', tone: 'text-[#E0563B]' },
      { I: Scale, t: 'Compare offers', s: 'From our lending partners', tone: 'text-[#2F7D6B]' },
      { I: ReceiptIc, t: 'Clear costs', s: 'APR and all fees shown upfront', tone: 'text-sapphire' },
      { I: Phone, t: 'Digital process', s: 'Upload documents from your phone', tone: 'text-navy' },
    ],
  },
  business: {
    title: 'Business Loans to Run and Grow Your Business',
    intro: 'Money for stock, suppliers, machines or a new branch — from banks and NBFCs, with an online application built for busy owners.',
    more: 'Keep your GST returns, income tax returns and bank statements handy. The lender studies your business papers and, if approved, sends the money to your business account.',
    product: 'Business Loan', formTitle: 'Business Loan, Made Simple',
    formLine: <>Apply online. <span className="text-sapphire">With or without collateral</span>, as lenders offer</>,
    features: [
      { I: WalletIc, t: 'Funds for growth', s: 'Working capital and expansion', tone: 'text-[#E0563B]' },
      { I: Building2, t: 'Collateral options', s: 'Secured and unsecured loans', tone: 'text-[#2F7D6B]' },
      { I: CalendarClock, t: 'Flexible repayment', s: 'Plans that suit your cash flow', tone: 'text-sapphire' },
      { I: Upload, t: 'Digital process', s: 'Upload GST and ITR online', tone: 'text-navy' },
    ],
  },
  securities: {
    title: 'Loan Against Shares, Mutual Funds and Insurance',
    intro: 'Pledge your investments and get money without selling them. They stay in your name and can keep growing.',
    more: 'Banks can lend up to about 60% of the value of listed shares, 75% of equity funds and 85% of debt funds under RBI rules, while many NBFCs lend less. Insurance policies with a surrender value usually get 80–90% of that value.',
    product: 'Loan Against Investments', formTitle: 'Borrow Without Selling',
    formLine: <>Pledge online with an <span className="text-sapphire">OTP</span>. Keep <span className="text-sapphire">your investments</span></>,
    features: [
      { I: PiggyBank, t: 'Keep your investments', s: 'No need to sell', tone: 'text-[#E0563B]' },
      { I: Layers, t: 'Shares, funds and policies', s: 'Pledge what you already hold', tone: 'text-[#2F7D6B]' },
      { I: KeyRound, t: 'Online pledge', s: 'Approve with an OTP', tone: 'text-sapphire' },
      { I: Percent, t: 'Interest on use', s: 'On credit-limit loans', tone: 'text-navy' },
    ],
  },
};
import { Faq, HowItWorks } from '../components/sections';

export type Kind = 'personal' | 'business' | 'securities';

const copy = {
  personal: {
    kicker: 'Personal Loan', title: 'Make Your Dreams Possible.',
    intro: 'Money for travel, a home makeover, studies, a wedding or a medical bill. Apply online from your phone.',
    art: <ProductImage k="personal" alt="Salaried professional at her desk" />, label: 'A salaried professional at her desk',
    usesTitle: 'What you can use it for',
    uses: [['Travel', Plane], ['Home makeover', HomeIc], ['Studies', GraduationCap], ['Medical bills', HeartPulse]] as const,
    features: ['Apply online from any phone or computer', 'Choose an EMI plan that suits you (as the lender offers)', 'Less paperwork in many cases', 'See the lender’s name, interest rate and every fee before you say yes'],
    docs: [['ID proof (like Aadhaar or passport)', IdCard], ['PAN card', FileText], ['Address proof', HomeIc], ['Salary slips or income proof', Receipt], ['Recent bank statements', Landmark]] as const,
    criteria: ['You live in India', 'You have a regular income', 'Each lender has its own rules for age, income and credit score'],
  },
  business: {
    kicker: 'Business Loan', title: 'Fuel Your Next Big Move.',
    intro: 'Money to run or grow your business — buy stock, pay suppliers, add machines or open a new branch.',
    art: <ProductImage k="business" alt="Shop owner with a tablet" />, label: 'A shop owner checking sales on a tablet',
    usesTitle: 'What you can use it for',
    uses: [['Day-to-day costs', Wallet], ['Growing your business', TrendingUp], ['Buying stock', Package], ['Machines and equipment', Factory]] as const,
    features: ['Money for day-to-day business costs', 'Money to grow or expand', 'Repayment plans that suit your cash flow (as the lender offers)', 'Apply and upload documents online'],
    docs: [['ID and address proof of the owner, partners or directors', IdCard], ['Business PAN and registration proof', Building], ['GST certificate and returns, if you have GST', Receipt], ['Recent bank statements', Landmark], ['Income tax returns or financial statements', FileText]] as const,
    criteria: ['Your business is up and running', 'The lender will look at your sales and bank history', 'The lender will check the credit score of the business and its owners'],
  },
  securities: {
    kicker: 'Loan Against Shares, Mutual Funds & Insurance', title: 'Get Money Without Selling Your Investments.',
    intro: 'Pledge your shares, mutual funds or insurance policy to a lender and get a loan. Your investments stay yours and can keep growing.',
    art: <ProductImage k="securities" alt="Investor with market charts" />, label: 'An investor watching share and mutual fund charts',
    usesTitle: 'What you can pledge',
    uses: [['Shares', LineChart], ['Mutual funds', PieChart], ['Insurance policies', ShieldCheck], ['Mixed portfolio', Wallet]] as const,
    features: ['No need to sell your investments', 'Shares and mutual funds are pledged online through your demat account or fund registrar', 'Some lenders give a credit limit: you pay interest only on the money you actually use', 'When you repay, the pledge is removed and your investments are fully free again'],
    docs: [['PAN card', FileText], ['ID and address proof', IdCard], ['Demat account details (for shares)', LineChart], ['Mutual fund folio details', PieChart], ['Insurance policy document', ShieldCheck], ['Bank account details', Landmark]] as const,
    criteria: ['The investments are in your name', 'Only shares and funds the lender approves can be pledged', 'Insurance: usually policies that have a surrender value, like endowment or money-back plans. Pure term plans usually don’t qualify'],
  },
};

const lasSteps = [
  { I: PieChart, t: 'Choose what to pledge', d: 'Pick the shares, mutual funds or policy you want to use.' },
  { I: Lock, t: 'Pledge it online', d: 'You approve the pledge with an OTP. The investment stays in your name.' },
  { I: BadgeIndianRupee, t: 'Get the money', d: 'If the lender approves, money is sent to your bank account.' },
  { I: Unlock, t: 'Repay and release', d: 'Pay back the loan and the pledge is removed.' },
];

export default function LoanPage({ kind }: { kind: Kind }) {
  const c = copy[kind];
  const las = kind === 'securities';
  return (
    <>
      <LoanHero {...hero[kind]} image={c.art} applyTo={las ? 'apply-securities' : kind === 'business' ? 'apply-business' : 'apply'} />

      <section className="band pt-0">
        <div className="wrap">
          <h2 className="mb-4 text-[24px] font-bold">{c.usesTitle}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {c.uses.map(([l, I], i) => (
              <Reveal key={l} delay={i * .06} className="rounded-[24px] bg-white p-6 shadow-soft">
                <I className="size-6 text-gold-dark" strokeWidth={1.5} aria-hidden />
                <p className="serif mt-5 text-[24px] font-semibold">{l}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {las && (
        <section className="band bg-navy text-ivory">
          <div className="wrap">
            <SectionHead dark kicker="How it works" title="Four simple steps." />
            <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {lasSteps.map(({ I, t, d }, i) => (
                <Reveal key={t} delay={i * .08} className="rounded-[26px] bg-white/[.06] p-6 ring-1 ring-white/10">
                  <span className="grid size-12 place-items-center rounded-2xl bg-gold/15 ring-1 ring-gold/40"><I className="size-5 text-gold" /></span>
                  <p className="mt-6 text-[14px] font-bold text-gold">Step {i + 1}</p>
                  <h3 className="mt-1 text-[24px] font-semibold text-ivory">{t}</h3>
                  <p className="mt-2 text-[15px] text-ivory/75">{d}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="band">
        <div className="wrap">
          <SectionHead kicker="Why choose it" title="What you get." />
          <ul className="grid gap-3 sm:grid-cols-2">
            {c.features.map((f) => <li key={f} className="flex items-start gap-3 rounded-2xl bg-white p-4 text-[15.5px] shadow-soft"><span className="grid size-7 flex-none place-items-center rounded-full bg-ice"><Check className="size-4 text-navy" /></span>{f}</li>)}
          </ul>
        </div>
      </section>

      <EligibilityDetails product={kind} title={las ? 'Who can apply and what you can pledge' : kind === 'business' ? 'Who can get a business loan' : 'Who can get a personal loan'} />

      {las ? (
        <section className="band">
          <div className="wrap grid gap-6 lg:grid-cols-2">
            <SectionHead kicker="Good to know" title="Before you pledge." />
            <div className="grid content-start gap-4">
              <Notice>How much you can borrow depends on the type and value of your investments. Each lender sets its own limit, and the rules from SEBI and RBI also apply.</Notice>
              <Notice>Share and fund prices go up and down. If the value of your pledged investments falls too much, the lender may ask you to pay some money back or pledge more. If you don’t, the lender can sell part of what you pledged.</Notice>
              <Notice>While pledged, you can’t sell or redeem those investments. You still get dividends and keep your ownership.</Notice>
            </div>
          </div>
        </section>
      ) : (
        <section className="band">
          <div className="wrap">
            <SectionHead kicker="Plan your EMIs" title="Work out your monthly EMI." />
            <EmiCalculator compact />
            <div className="mt-8"><Notice>The lender decides the interest rate, fees, loan amount and time to repay. You’ll see all of these in the Key Fact Statement before you say yes.</Notice></div>
          </div>
        </section>
      )}
      {!las && <HowItWorks />}
      <Faq />
    </>
  );
}
