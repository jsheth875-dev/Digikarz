/**
 * Typical eligibility across Indian lenders (researched Nov 2026).
 * Written in our own words. These are common market ranges, not DigiKarz's
 * or any one lender's policy. Update when lending partners are confirmed.
 */
export type Row = { k: string; v: string };
export type Profile = { id: string; label: string; rows: Row[]; docs: string[] };
export type Eligibility = { profiles: Profile[]; tips: string[]; fees: string[]; note: string };

export const eligibility: Record<'personal' | 'business' | 'securities' | 'cards', Eligibility> = {
  personal: {
    profiles: [
      {
        id: 'salaried', label: 'Salaried',
        rows: [
          { k: 'Age', v: '21 to 60 years (some lenders want the loan to end by age 58–60)' },
          { k: 'Monthly take-home pay', v: 'Usually ₹15,000 to ₹25,000 or more. Metro cities often need a higher salary' },
          { k: 'Work experience', v: 'About 2 years in total, with at least 1 year at your current company' },
          { k: 'Employer', v: 'Private company, MNC, government or public sector. Bigger, well-known employers often get better terms' },
          { k: 'Credit score', v: '750 or above is preferred. Some lenders accept 700+' },
          { k: 'Existing EMIs', v: 'All your EMIs together (including the new one) should usually stay within 50% of your pay' },
          { k: 'Residence', v: 'Indian resident, living in a city the lender serves' },
        ],
        docs: ['PAN card', 'ID proof — Aadhaar, passport, voter ID or driving licence', 'Address proof — Aadhaar, utility bill, rent agreement or passport', 'Salary slips for the last 2–3 months', 'Bank statement for the last 3–6 months (salary account)', 'Form 16 or latest income tax return (for larger loans)', 'Recent passport-size photo'],
      },
      {
        id: 'self', label: 'Self-employed',
        rows: [
          { k: 'Age', v: '21 to 65 years' },
          { k: 'Income', v: 'Steady income shown in your tax returns. Many lenders look for about ₹30,000 a month or more' },
          { k: 'Business or practice', v: 'Running for at least 2–3 years' },
          { k: 'Credit score', v: '750 or above is preferred. Some lenders accept 700+' },
          { k: 'Existing EMIs', v: 'All EMIs together should usually stay within 50% of your monthly income' },
          { k: 'Who can apply', v: 'Doctors, CAs, architects, consultants, shop owners and other self-employed people' },
        ],
        docs: ['PAN card', 'ID and address proof', 'Income tax returns for the last 2 years with income calculation', 'Profit & loss statement and balance sheet (last 2 years)', 'Bank statement for the last 6 months', 'Proof of business — GST certificate, shop licence or registration'],
      },
    ],
    tips: ['Keep your credit score above 750 — pay every EMI and card bill on time', 'Close small loans or card dues before applying, so more of your pay is free for the new EMI', 'Don’t apply with many lenders at once. Each application adds a credit check', 'Choose a longer repayment time to lower the EMI if your income is tight', 'Add a co-applicant with income (like your spouse) if the lender allows it'],
    fees: ['Processing fee (usually a percentage of the loan amount, plus GST)', 'Part-payment or early closure charges', 'Late payment charges and bounce charges', 'Stamp duty as per your state'],
    note: 'These are common requirements across banks and NBFCs. Each lender sets its own rules and checks your full profile.',
  },

  business: {
    profiles: [
      {
        id: 'unsecured', label: 'Business loan (no collateral)',
        rows: [
          { k: 'Age', v: '21 to 65 years (for the owner or main partner/director)' },
          { k: 'Business running for', v: 'At least 1 year. Many banks ask for 2–3 years' },
          { k: 'Profit', v: 'Business should be making a profit — usually for at least the last 1–2 years' },
          { k: 'Yearly sales (turnover)', v: 'Varies a lot by lender. Banks often look for ₹30 lakh to ₹1 crore or more; some NBFCs accept smaller businesses' },
          { k: 'Credit score', v: '700 or above for the business and its owners' },
          { k: 'Existing debt', v: 'Total EMIs should usually stay within about 50–55% of income' },
          { k: 'Business types', v: 'Proprietors, partnerships, LLPs and private companies in trading, manufacturing or services. Also self-employed professionals' },
        ],
        docs: ['PAN of the business and of the owners/partners/directors', 'ID and address proof of the owners', 'Business registration — GST certificate, shop & establishment licence, partnership deed or company registration', 'GST returns for the last 12 months', 'Income tax returns for the last 2–3 years', 'Profit & loss statement and balance sheet (CA-audited where needed)', 'Business bank statements for the last 6–12 months'],
      },
      {
        id: 'secured', label: 'Business loan (with collateral)',
        rows: [
          { k: 'Collateral', v: 'Property, fixed deposits, machinery or other assets the lender accepts' },
          { k: 'Loan amount', v: 'Depends on the value of the collateral as well as your business income' },
          { k: 'Business running for', v: 'Lenders may be more flexible on age of business when collateral is given' },
          { k: 'Credit score', v: 'Good repayment history still matters — usually 650–700 or above' },
          { k: 'Interest rate', v: 'Usually lower than a loan without collateral' },
        ],
        docs: ['All documents listed for a business loan without collateral', 'Ownership papers of the property or asset', 'Valuation report (the lender usually arranges this)', 'Approved building plan and tax receipts (for property)'],
      },
    ],
    tips: ['File GST returns and income tax returns on time — lenders check them closely', 'Keep business and personal money in separate bank accounts', 'Avoid cheque bounces in your business account', 'Show steady sales month to month rather than big ups and downs', 'Keep your audited accounts and registration papers ready before applying'],
    fees: ['Processing fee (percentage of the loan, plus GST)', 'Early closure or part-payment charges (common on business loans)', 'Late payment and bounce charges', 'Valuation and legal fees for secured loans'],
    note: 'Business loan rules differ a lot between banks and NBFCs. The lender decides after studying your business papers.',
  },

  securities: {
    profiles: [
      {
        id: 'shares', label: 'Shares',
        rows: [
          { k: 'Who can apply', v: 'Resident Indians, usually 18 years or older. Some lenders also allow NRIs, HUFs or companies' },
          { k: 'What you can pledge', v: 'Listed shares in your own demat account, from the lender’s approved list' },
          { k: 'How much you can get', v: 'Banks: up to about 60% of the share value under RBI rules revised in October 2025. Many NBFCs still lend up to 50%' },
          { k: 'Loan limit', v: 'RBI allows banks to lend individuals up to ₹1 crore against shares' },
          { k: 'Credit score', v: 'Usually checked, but the pledged shares matter most' },
          { k: 'How interest works', v: 'Often an overdraft-style limit — you pay interest only on the money you use' },
        ],
        docs: ['PAN card', 'ID and address proof (KYC)', 'Demat account details and holding statement', 'Bank account details or a cancelled cheque', 'Signed pledge request (done online with an OTP through NSDL/CDSL)'],
      },
      {
        id: 'mf', label: 'Mutual funds',
        rows: [
          { k: 'Who can apply', v: 'Resident Indians, usually 18 years or older' },
          { k: 'What you can pledge', v: 'Mutual fund units in your name, held with a registrar such as CAMS or KFintech' },
          { k: 'Equity funds', v: 'Banks: up to about 75% of the NAV (RBI rules, October 2025). NBFCs often give about 50%' },
          { k: 'Debt funds', v: 'Banks: up to about 85% of the NAV. Actual limits depend on the fund and lender' },
          { k: 'Units held jointly', v: 'Some lenders only accept units held in a single name' },
          { k: 'How interest works', v: 'Usually a credit limit — interest only on the amount you use' },
        ],
        docs: ['PAN card', 'KYC documents', 'Consolidated account statement (CAS) or folio numbers', 'Bank account details', 'Online lien marking approved with an OTP'],
      },
      {
        id: 'insurance', label: 'Insurance policy',
        rows: [
          { k: 'Who can apply', v: 'The policyholder, usually 18 years or older' },
          { k: 'Policies accepted', v: 'Endowment, money-back and whole-life plans. Some lenders also take ULIPs' },
          { k: 'Not accepted', v: 'Pure term insurance plans — they have no surrender value' },
          { k: 'Surrender value', v: 'The policy must have built up a surrender value — usually after paying premiums for 2–3 years' },
          { k: 'How much you can get', v: 'Usually 80–90% of the surrender value (lower for paid-up policies)' },
          { k: 'Important', v: 'If the loan plus interest grows bigger than the surrender value, the insurer can end the policy' },
        ],
        docs: ['Original policy document', 'Latest premium paid receipt', 'PAN card and KYC documents', 'Assignment form (policy is assigned to the lender)', 'Bank account details or a cancelled cheque'],
      },
    ],
    tips: ['Pledge only what you can leave untouched for the loan period', 'Debt funds usually give a higher limit than shares or equity funds', 'Keep some spare value so a market fall doesn’t trigger a call to repay', 'Repay early to release your pledge and save interest', 'Check if the lender charges interest only on the amount used'],
    fees: ['Processing fee', 'Pledge or lien-marking charges (depository and lender)', 'Annual renewal charges on credit-limit loans', 'Charges if the lender has to sell pledged securities'],
    note: 'Limits follow RBI rules and each lender’s own policy. The lender decides which investments it accepts and how much it lends.',
  },

  cards: {
    profiles: [
      {
        id: 'salaried', label: 'Salaried',
        rows: [
          { k: 'Age', v: '18 or 21 years (depending on the bank) up to about 60–70 years' },
          { k: 'Income', v: 'Entry-level cards often need about ₹1–3 lakh a year. Premium cards need much more' },
          { k: 'Credit score', v: '750 or above is preferred' },
          { k: 'Residence', v: 'Indian resident, living in a city the bank serves' },
          { k: 'Existing cards and loans', v: 'Too many existing debts or recent applications can lower your chances' },
        ],
        docs: ['PAN card', 'ID proof — Aadhaar, passport, voter ID or driving licence', 'Address proof', 'Latest salary slips (1–3 months)', 'Bank statement (3 months)', 'Form 16 (for some cards)'],
      },
      {
        id: 'self', label: 'Self-employed',
        rows: [
          { k: 'Age', v: '21 years up to about 65–70 years' },
          { k: 'Income', v: 'Many banks look for about ₹2.4 lakh a year or more in your tax returns' },
          { k: 'Credit score', v: '750 or above is preferred' },
          { k: 'Business', v: 'Running steadily, shown in your income tax returns and bank statements' },
        ],
        docs: ['PAN card', 'ID and address proof', 'Latest income tax return', 'Bank statement (3–6 months)', 'Proof of business (GST or registration)'],
      },
      {
        id: 'fd', label: 'No income proof',
        rows: [
          { k: 'Option', v: 'A secured credit card against a fixed deposit' },
          { k: 'Credit limit', v: 'A part of your FD amount, as decided by the bank' },
          { k: 'Who it suits', v: 'Students, homemakers, first-time card users or people rebuilding a credit score' },
          { k: 'Income proof', v: 'Usually not needed' },
        ],
        docs: ['PAN card', 'ID and address proof', 'Fixed deposit with the issuing bank'],
      },
    ],
    tips: ['Check the card’s minimum income before you apply', 'Pay your full card bill on time to build your score', 'Keep card usage below about 30–40% of your limit', 'Don’t apply for many cards at once', 'Start with an entry-level or FD-backed card if you are new to credit'],
    fees: ['Joining fee and annual fee (and the spend needed to waive it)', 'Interest on unpaid bills', 'Late payment charges', 'Cash withdrawal fee and forex mark-up', 'Read the bank’s MITC (Most Important Terms and Conditions) for the full list'],
    note: 'Each bank sets its own rules for each card. Approval and credit limit are decided only by the bank.',
  },
};
