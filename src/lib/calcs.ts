/**
 * Calculator definitions. Every calculator is plain maths on what the user enters.
 * No rates are pre-filled as facts: default values are examples the user changes.
 */
import { emi, inr, inrShort, principalFor } from './finance';

export type Input = { key: string; label: string; min: number; max: number; step: number; def: number; unit: 'inr' | 'pct' | 'yrs' | 'mo' | 'num'; hint?: string };
export type Choice = { key: string; label: string; options: { v: string; l: string }[]; def: string };
export type Result = {
  headline: { label: string; value: string };
  rows: { label: string; value: string; strong?: boolean }[];
  split?: { a: { label: string; value: number }; b: { label: string; value: number } };
  note?: string;
};
export type Calc = {
  id: string; group: 'emi' | 'eligibility' | 'investment'; title: string; short: string; intro: string;
  inputs: Input[]; choices?: Choice[];
  compute: (v: Record<string, number>, c: Record<string, string>) => Result;
  how: string[]; cta?: { to: string; label: string };
};

const emiCalc = (id: string, title: string, short: string, intro: string, amt: [number, number, number], yrs: [number, number, number], rate: number, cta: Calc['cta'], extraHow: string[] = [], defs: { p?: number; y?: number } = {}): Calc => ({
  id, group: 'emi', title, short, intro, cta,
  inputs: [
    { key: 'p', label: 'Loan amount', min: amt[0], max: amt[1], step: amt[2], def: defs.p ?? Math.min(amt[1], Math.max(amt[0], Math.round(amt[1] / 5 / amt[2]) * amt[2])), unit: 'inr' },
    { key: 'r', label: 'Interest rate (per year)', min: 1, max: 30, step: 0.05, def: rate, unit: 'pct', hint: 'Use the rate your lender quotes you.' },
    { key: 'y', label: 'Time to repay', min: yrs[0], max: yrs[1], step: yrs[2], def: defs.y ?? Math.min(yrs[1], Math.max(yrs[0], 3)), unit: 'yrs' },
  ],
  compute: ({ p, r, y }) => {
    const m = emi(p, r, y * 12), total = m * y * 12;
    return {
      headline: { label: 'Monthly EMI', value: inr(m) },
      rows: [{ label: 'Loan amount', value: inr(p) }, { label: 'Total interest', value: inr(total - p) }, { label: 'Total you pay back', value: inr(total), strong: true }],
      split: { a: { label: 'Loan amount', value: p }, b: { label: 'Interest', value: total - p } },
    };
  },
  how: ['EMI = P × r × (1 + r)ⁿ ÷ ((1 + r)ⁿ − 1). P is the loan amount, r is the monthly rate (yearly rate ÷ 12 ÷ 100) and n is the number of months.', 'Early EMIs are mostly interest. Later EMIs mostly pay back the loan amount.', ...extraHow],
});

/** Outstanding balance after k EMIs */
const balanceAfter = (p: number, rate: number, n: number, k: number) => {
  const r = rate / 1200, e = emi(p, rate, n);
  if (r === 0) return p - e * k;
  return p * Math.pow(1 + r, k) - e * (Math.pow(1 + r, k) - 1) / r;
};

const prepayCalc = (id: string, title: string, short: string, amtMax: number, yrsMax: number, rate: number, cta: Calc['cta']): Calc => ({
  id, group: 'eligibility', title, short, cta,
  intro: 'See how much interest you save by paying part of your loan early, and whether to cut your EMI or finish sooner.',
  inputs: [
    { key: 'p', label: 'Original loan amount', min: 50000, max: amtMax, step: 10000, def: Math.round(amtMax / 5 / 10000) * 10000, unit: 'inr' },
    { key: 'r', label: 'Interest rate (per year)', min: 1, max: 30, step: 0.05, def: rate, unit: 'pct' },
    { key: 'y', label: 'Original time to repay', min: 1, max: yrsMax, step: 1, def: Math.min(yrsMax, yrsMax > 10 ? 20 : 5), unit: 'yrs' },
    { key: 'k', label: 'EMIs already paid', min: 0, max: yrsMax * 12 - 1, step: 1, def: 12, unit: 'mo' },
    { key: 'x', label: 'Part-payment amount', min: 10000, max: amtMax, step: 5000, def: Math.round(amtMax / 25 / 5000) * 5000, unit: 'inr' },
  ],
  compute: ({ p, r, y, k, x }) => {
    const n = y * 12, e = emi(p, r, n);
    const kk = Math.min(k, n - 1);
    const bal = Math.max(0, balanceAfter(p, r, n, kk));
    const left = n - kk, pay = Math.min(x, bal);
    const nb = bal - pay, rr = r / 1200;
    const interestNoPrepay = e * left - bal;
    const newEmi = emi(nb, r, left);
    const interestLowerEmi = newEmi * left - nb;
    const months = nb <= 0 ? 0 : rr === 0 ? nb / e : -Math.log(1 - (nb * rr) / e) / Math.log(1 + rr);
    const interestShorter = e * months - nb;
    return {
      headline: { label: 'Interest saved (finish sooner)', value: inr(Math.max(0, interestNoPrepay - interestShorter)) },
      rows: [
        { label: 'Current EMI', value: inr(e) },
        { label: 'Loan left before part-payment', value: inr(bal) },
        { label: 'Option 1 — Keep EMI, finish early by', value: `${Math.max(0, Math.round(left - months))} months`, strong: true },
        { label: 'Option 2 — Keep time, new EMI', value: inr(newEmi), strong: true },
        { label: 'Interest saved with option 2', value: inr(Math.max(0, interestNoPrepay - interestLowerEmi)) },
      ],
      split: { a: { label: 'Interest still to pay', value: Math.max(0, interestShorter) }, b: { label: 'Interest saved', value: Math.max(0, interestNoPrepay - interestShorter) } },
      note: 'Some lenders charge a fee for part-payment, especially on fixed-rate or business loans. Check your loan agreement.',
    };
  },
  how: ['We work out what you still owe after the EMIs you have paid, then subtract your part-payment.', 'Option 1 keeps your EMI the same so the loan ends sooner. Option 2 keeps the end date the same so your EMI drops. Option 1 usually saves more interest.'],
});

const eligCalc = (id: string, title: string, short: string, yrsMax: number, rate: number, cta: Calc['cta']): Calc => ({
  id, group: 'eligibility', title, short, cta,
  intro: 'Find out roughly how big a loan your income can support. This is a guide only — each lender has its own rules.',
  inputs: [
    { key: 'inc', label: 'Monthly take-home pay', min: 10000, max: 1000000, step: 1000, def: 75000, unit: 'inr' },
    { key: 'ex', label: 'EMIs you already pay each month', min: 0, max: 500000, step: 500, def: 5000, unit: 'inr' },
    { key: 'f', label: 'Share of pay for all EMIs', min: 30, max: 70, step: 1, def: 50, unit: 'pct', hint: 'An example limit. Lenders use their own.' },
    { key: 'r', label: 'Interest rate (per year)', min: 1, max: 30, step: 0.05, def: rate, unit: 'pct' },
    { key: 'y', label: 'Time to repay', min: 1, max: yrsMax, step: 1, def: Math.min(yrsMax, yrsMax > 10 ? 20 : 5), unit: 'yrs' },
  ],
  compute: ({ inc, ex, f, r, y }) => {
    const room = Math.max(0, inc * f / 100 - ex);
    const loan = principalFor(room, r, y * 12);
    return {
      headline: { label: 'You may be able to borrow up to', value: inr(loan) },
      rows: [{ label: 'Room for a new EMI', value: inr(room) + ' / month' }, { label: 'Pay left after all EMIs', value: inr(inc - ex - room) + ' / month' }, { label: 'Total you would pay back', value: inr(room * y * 12), strong: true }],
      split: { a: { label: 'Existing EMIs', value: ex }, b: { label: 'Room for new EMI', value: room } },
      note: room <= 0 ? 'Your current EMIs already use this share of your pay. Paying some off first may help.' : 'This is not an offer or approval. The lender also looks at your credit score, job and other details.',
    };
  },
  how: ['We take your chosen share of monthly pay, subtract EMIs you already pay, and treat what’s left as room for a new EMI.', 'Then we work out the loan amount that EMI can repay at your rate and time.'],
});

export const calcs: Calc[] = [
  emiCalc('calc-personal-emi', 'Personal Loan EMI Calculator', 'Personal Loan EMI', 'Work out the monthly EMI, total interest and total payback on a personal loan.', [10000, 4000000, 5000], [1, 7, 1], 12, { to: 'personal-loan', label: 'Explore Personal Loan' }, [], { p: 500000 }),
  emiCalc('calc-business-emi', 'Business Loan EMI Calculator', 'Business Loan EMI', 'Plan your business loan EMI against your monthly cash flow.', [50000, 10000000, 10000], [1, 10, 1], 15, { to: 'business-loan', label: 'Explore Business Loan' }, [], { p: 1000000 }),
  emiCalc('calc-home-emi', 'Home Loan EMI Calculator', 'Home Loan EMI', 'See the EMI on a home loan over a long repayment period.', [500000, 50000000, 50000], [5, 30, 1], 8.5, { to: 'contact', label: 'Ask us about home loans' }, ['Home loan rates are often linked to a benchmark and can change during the loan. Your EMI or tenure may change with them.'], { p: 5000000, y: 20 }),
  emiCalc('calc-mudra-emi', 'Mudra Loan EMI Calculator', 'Mudra Loan EMI', 'Mudra loans are for small and micro businesses. Plan the EMI here.', [10000, 2000000, 5000], [1, 7, 1], 10, { to: 'business-loan', label: 'Explore Business Loan' }, ['Loan limits and categories under the Mudra scheme are set by the government. Check the current limits with your lender.'], { p: 500000 }),

  eligCalc('calc-personal-eligibility', 'Personal Loan Eligibility Calculator', 'Personal Loan Eligibility', 7, 12, { to: 'apply', label: 'Apply for Personal Loan' }),
  eligCalc('calc-home-eligibility', 'Home Loan Eligibility Calculator', 'Home Loan Eligibility', 30, 8.5, { to: 'contact', label: 'Ask us about home loans' }),
  prepayCalc('calc-personal-prepayment', 'Personal Loan Prepayment Calculator', 'Personal Loan Prepayment', 4000000, 7, 12, { to: 'personal-loan', label: 'Explore Personal Loan' }),
  prepayCalc('calc-home-prepayment', 'Home Loan Prepayment Calculator', 'Home Loan Prepayment', 30000000, 30, 8.5, { to: 'contact', label: 'Ask us about home loans' }),
  {
    id: 'calc-las', group: 'eligibility', title: 'Loan Against Shares & Mutual Funds Calculator', short: 'Loan Against Shares / MF',
    intro: 'See roughly how much you could borrow against your investments, and the monthly interest if you use it all.',
    inputs: [
      { key: 'v', label: 'Value of investments you will pledge', min: 50000, max: 50000000, step: 10000, def: 1000000, unit: 'inr' },
      { key: 'ltv', label: 'Share of value the lender gives', min: 10, max: 90, step: 1, def: 50, unit: 'pct', hint: 'An example. Lenders set this by type: shares, equity funds, debt funds, policies.' },
      { key: 'r', label: 'Interest rate (per year)', min: 1, max: 24, step: 0.05, def: 10.5, unit: 'pct' },
      { key: 'm', label: 'Months you need the money', min: 1, max: 36, step: 1, def: 12, unit: 'mo' },
    ],
    compute: ({ v, ltv, r, m }) => {
      const limit = v * ltv / 100, monthly = limit * r / 1200;
      return {
        headline: { label: 'You could borrow up to', value: inr(limit) },
        rows: [{ label: 'Interest per month (full amount used)', value: inr(monthly) }, { label: `Total interest for ${m} months`, value: inr(monthly * m) }, { label: 'Your investments stay worth', value: inr(v), strong: true }],
        split: { a: { label: 'Loan amount', value: limit }, b: { label: 'Rest of your investments', value: v - limit } },
        note: 'If market prices fall, the lender may ask you to repay some money or pledge more. Many lenders charge interest only on the amount you actually use.',
      };
    },
    how: ['Loan limit = value of pledged investments × the share the lender allows.', 'Interest is shown as simple monthly interest on the full limit. If you use less, you pay less.'],
    cta: { to: 'loan-against-securities', label: 'Explore Loan Against Investments' },
  },

  {
    id: 'calc-fd', group: 'investment', title: 'Fixed Deposit Calculator', short: 'Fixed Deposit',
    intro: 'See what your fixed deposit will be worth when it matures.',
    inputs: [
      { key: 'p', label: 'Deposit amount', min: 1000, max: 10000000, step: 1000, def: 100000, unit: 'inr' },
      { key: 'r', label: 'Interest rate (per year)', min: 1, max: 12, step: 0.05, def: 7, unit: 'pct', hint: 'Use your bank’s current FD rate.' },
      { key: 'y', label: 'Time period', min: 1, max: 10, step: 1, def: 5, unit: 'yrs' },
    ],
    choices: [{ key: 'c', label: 'Interest added', options: [{ v: '12', l: 'Monthly' }, { v: '4', l: 'Every 3 months' }, { v: '2', l: 'Every 6 months' }, { v: '1', l: 'Yearly' }], def: '4' }],
    compute: ({ p, r, y }, { c }) => {
      const n = Number(c), a = p * Math.pow(1 + r / 100 / n, n * y);
      return {
        headline: { label: 'Maturity amount', value: inr(a) },
        rows: [{ label: 'You deposit', value: inr(p) }, { label: 'Interest earned', value: inr(a - p) }, { label: 'Maturity amount', value: inr(a), strong: true }],
        split: { a: { label: 'Deposit', value: p }, b: { label: 'Interest', value: a - p } },
        note: 'Interest on FDs is taxable. TDS may be deducted if interest crosses the limit in a year.',
      };
    },
    how: ['Maturity = P × (1 + r ÷ n)^(n × t). P is the deposit, r is the yearly rate, n is how often interest is added each year, t is years.'],
  },
  {
    id: 'calc-post-office-fd', group: 'investment', title: 'Post Office FD (Time Deposit) Calculator', short: 'Post Office FD',
    intro: 'Estimate the maturity value of a Post Office Time Deposit.',
    inputs: [
      { key: 'p', label: 'Deposit amount', min: 1000, max: 10000000, step: 1000, def: 100000, unit: 'inr' },
      { key: 'r', label: 'Interest rate (per year)', min: 1, max: 12, step: 0.05, def: 7, unit: 'pct', hint: 'Rates are set by the government each quarter. Check India Post for today’s rate.' },
    ],
    choices: [{ key: 't', label: 'Deposit period', options: [{ v: '1', l: '1 year' }, { v: '2', l: '2 years' }, { v: '3', l: '3 years' }, { v: '5', l: '5 years' }], def: '5' }],
    compute: ({ p, r }, { t }) => {
      const y = Number(t), a = p * Math.pow(1 + r / 400, 4 * y);
      return {
        headline: { label: 'Maturity amount', value: inr(a) },
        rows: [{ label: 'You deposit', value: inr(p) }, { label: 'Interest earned', value: inr(a - p) }, { label: 'Maturity amount', value: inr(a), strong: true }],
        split: { a: { label: 'Deposit', value: p }, b: { label: 'Interest', value: a - p } },
        note: 'The 5-year Time Deposit may qualify for a tax deduction under Section 80C (old tax regime).',
      };
    },
    how: ['Interest is worked out every 3 months (quarterly compounding): Maturity = P × (1 + r ÷ 4)^(4 × years).'],
  },
  {
    id: 'calc-sip', group: 'investment', title: 'SIP Calculator', short: 'SIP',
    intro: 'See what a monthly SIP in a mutual fund could grow to over time.',
    inputs: [
      { key: 'p', label: 'Monthly SIP amount', min: 500, max: 500000, step: 500, def: 10000, unit: 'inr' },
      { key: 'r', label: 'Expected return (per year)', min: 1, max: 20, step: 0.5, def: 12, unit: 'pct', hint: 'Returns are not guaranteed. Try a few values.' },
      { key: 'y', label: 'Time period', min: 1, max: 40, step: 1, def: 10, unit: 'yrs' },
    ],
    compute: ({ p, r, y }) => {
      const i = r / 1200, n = y * 12, fv = p * ((Math.pow(1 + i, n) - 1) / i) * (1 + i), inv = p * n;
      return {
        headline: { label: 'Estimated value', value: inr(fv) },
        rows: [{ label: 'You invest', value: inr(inv) }, { label: 'Estimated gains', value: inr(fv - inv) }, { label: 'Estimated value', value: inr(fv), strong: true }],
        split: { a: { label: 'Invested', value: inv }, b: { label: 'Gains', value: fv - inv } },
        note: 'Mutual fund investments are subject to market risks. Past returns don’t guarantee future returns.',
      };
    },
    how: ['Value = P × ((1 + i)ⁿ − 1) ÷ i × (1 + i). P is the monthly amount, i is the monthly return and n is the number of months.'],
  },
  {
    id: 'calc-daily-sip', group: 'investment', title: 'Daily SIP Calculator', short: 'Daily SIP',
    intro: 'See what investing a small amount every market day could grow to.',
    inputs: [
      { key: 'p', label: 'Daily amount', min: 50, max: 10000, step: 50, def: 300, unit: 'inr' },
      { key: 'r', label: 'Expected return (per year)', min: 1, max: 20, step: 0.5, def: 12, unit: 'pct', hint: 'Returns are not guaranteed. Try a few values.' },
      { key: 'y', label: 'Time period', min: 1, max: 40, step: 1, def: 10, unit: 'yrs' },
    ],
    compute: ({ p, r, y }) => {
      const days = 250, i = Math.pow(1 + r / 100, 1 / days) - 1, n = days * y;
      const fv = p * ((Math.pow(1 + i, n) - 1) / i) * (1 + i), inv = p * n;
      return {
        headline: { label: 'Estimated value', value: inr(fv) },
        rows: [{ label: 'You invest', value: inr(inv) }, { label: 'Estimated gains', value: inr(fv - inv) }, { label: 'Estimated value', value: inr(fv), strong: true }],
        split: { a: { label: 'Invested', value: inv }, b: { label: 'Gains', value: fv - inv } },
        note: 'Assumes about 250 market days a year. Mutual fund investments are subject to market risks.',
      };
    },
    how: ['Like a monthly SIP, but invested on every market day (about 250 a year), with the yearly return spread evenly across those days.'],
  },
];

export const groups = [
  { id: 'emi' as const, title: 'Loan EMI Calculators', theme: 'pink' as const },
  { id: 'eligibility' as const, title: 'Loan Eligibility & Prepayment', theme: 'teal' as const },
  { id: 'investment' as const, title: 'Investment Calculators', theme: 'blue' as const },
];

export const fmt = (u: Input['unit'], v: number) =>
  u === 'inr' ? inrShort(v) : u === 'pct' ? `${+v.toFixed(2)}%` : u === 'yrs' ? `${v} ${v === 1 ? 'year' : 'years'}` : u === 'mo' ? `${v} ${v === 1 ? 'month' : 'months'}` : String(v);
