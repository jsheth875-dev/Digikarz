/**
 * All marketing content lives here so it can be moved to a CMS.
 * Credit cards are PLACEHOLDERS: no issuer, fee, reward rate or benefit below is real.
 * Replace each entry only with verified issuer data before launch.
 * Copy is written in plain, everyday English: short sentences, no jargon.
 */
export type CardCategory = 'Cashback' | 'Rewards' | 'Premium' | 'Travel' | 'Fuel' | 'Co-branded' | 'Digital & UPI' | 'Business';

export type Finish = 'navy' | 'black' | 'gold' | 'pearl' | 'rose' | 'orange' | 'purple' | 'metal' | 'teal' | 'silver' | 'burgundy' | 'sky';

export type Card = {
  id: string;
  name: string;
  category: CardCategory;
  finish: Finish;
  network: string;          // shown on card art; '' when it depends on the variant issued
  tagline: string;
  benefitThemes: string[];  // key benefits, summarised in our own words
  fee?: string;             // joining / renewal fee (plus GST)
  waiver?: string;          // renewal fee waiver condition
  popular?: boolean;        // shown first and used in the swipe deck
  inviteOnly?: boolean;
};

export const ISSUER = 'HDFC Bank';
export const CARD_SOURCE = 'Card names, fees and key benefits summarised from HDFC Bank’s website (hdfc.bank.in), November 2026. Offers change often — always check the latest MITC on HDFC Bank’s site before applying.';
export const HDFC_CARDS_URL = 'https://www.hdfc.bank.in/credit-cards';

/**
 * HDFC Bank credit cards. Benefits are short summaries in our own words.
 * Fees: from HDFC Bank's fee-waiver and fees pages where available; otherwise "As per HDFC Bank MITC".
 * Card art is drawn by us in approximate colours — replace with official artwork from HDFC Bank's partner brand kit.
 */
export const cards: Card[] = [
  // Cashback & everyday
  { id: 'card-hdfc-millennia', name: 'Millennia Credit Card', category: 'Cashback', finish: 'sky', network: '', popular: true, fee: '₹1,000', waiver: 'Spend ₹1 lakh in a year',
    tagline: 'Cashback on the online brands you use most.', benefitThemes: ['5% cashback on partner brands like Amazon and BookMyShow', 'Gift vouchers worth ₹1,000 on milestone spends', 'Extra dining discounts with Swiggy Dineout'] },
  { id: 'card-hdfc-bharat', name: 'Bharat Credit Card', category: 'Cashback', finish: 'teal', network: '',
    tagline: 'Cashback on train tickets, bills and fuel.', benefitThemes: ['5% cashback on IRCTC, bill payments and fuel', 'Up to 50 interest-free days'] },
  { id: 'card-hdfc-titanium-edge', name: 'Titanium Edge Credit Card', category: 'Cashback', finish: 'silver', network: '',
    tagline: 'Everyday cashback with dining extras.', benefitThemes: ['Cashback on daily purchases', '50% more points at premium restaurants', 'Up to 50 interest-free days'] },

  // Rewards
  { id: 'card-hdfc-moneyback-plus', name: 'MoneyBack+ Credit Card', category: 'Rewards', finish: 'navy', network: '', popular: true, fee: '₹500',
    tagline: 'Rewards on everyday spends.', benefitThemes: ['10x CashPoints at select partner brands', 'Gift voucher on quarterly spends', 'Extra 10% off with Swiggy Dineout'] },
  { id: 'card-hdfc-moneyback', name: 'MoneyBack Credit Card', category: 'Rewards', finish: 'sky', network: '',
    tagline: 'A simple first rewards card.', benefitThemes: ['2 reward points per ₹200 spent', '500 CashPoints welcome bonus'] },
  { id: 'card-hdfc-freedom', name: 'Freedom Credit Card', category: 'Rewards', finish: 'rose', network: '',
    tagline: 'Rewards on your favourite everyday brands.', benefitThemes: ['10x CashPoints at select merchants', 'Extra 10% off with Swiggy Dineout', 'Up to 50 interest-free days'] },
  { id: 'card-hdfc-platinum-edge', name: 'Platinum Edge Credit Card', category: 'Rewards', finish: 'silver', network: '',
    tagline: 'Points on dining and everyday spends.', benefitThemes: ['2 reward points per ₹200', '50% extra points on dining', 'Fuel surcharge waiver'] },
  { id: 'card-hdfc-platinum-plus', name: 'Platinum Plus Credit Card', category: 'Rewards', finish: 'silver', network: '',
    tagline: 'Rewards for you and your family.', benefitThemes: ['2 reward points per ₹200', 'Up to 3 add-on cards', 'Fuel surcharge waiver'] },
  { id: 'card-hdfc-solitaire', name: 'Solitaire Credit Card', category: 'Rewards', finish: 'rose', network: '',
    tagline: 'Rewards and shopping vouchers.', benefitThemes: ['3 reward points per ₹200', '₹1,000 shopping vouchers', 'Fuel surcharge waiver'] },
  { id: 'card-hdfc-teachers-platinum', name: 'Teachers Platinum Credit Card', category: 'Rewards', finish: 'teal', network: '',
    tagline: 'Made for teachers.', benefitThemes: ['3x reward points on weekends', 'Rewards on utility bill payments', '500 bonus points on Teacher’s Day'] },

  // Digital & UPI
  { id: 'card-hdfc-pixel-play', name: 'PIXEL Play Credit Card', category: 'Digital & UPI', finish: 'purple', network: '', popular: true, fee: 'Lifetime free offer (check current terms)',
    tagline: 'A digital card you can customise.', benefitThemes: ['Up to 5% cashback on categories you choose', 'Pick your own card design and billing cycle'] },
  { id: 'card-hdfc-pixel-go', name: 'PIXEL Go Credit Card', category: 'Digital & UPI', finish: 'black', network: '', fee: 'Lifetime free offer (check current terms)',
    tagline: 'A simple digital card for UPI and everyday spends.', benefitThemes: ['1% cashback on select spends', 'Cashback on UPI spends', '25% off restaurants via Swiggy Dineout'] },
  { id: 'card-hdfc-upi-rupay', name: 'HDFC Bank UPI RuPay Credit Card', category: 'Digital & UPI', finish: 'navy', network: 'RuPay', popular: true,
    tagline: 'Use your credit card on UPI.', benefitThemes: ['Up to 3% CashPoints on daily and utility spends', 'Pay by UPI with an interest-free credit period', 'Renewal fee waiver on eligible spends'] },
  { id: 'card-hdfc-phonepe-ultimo', name: 'PhonePe HDFC Bank Ultimo Credit Card', category: 'Digital & UPI', finish: 'purple', network: '',
    tagline: 'Higher rewards on PhonePe.', benefitThemes: ['10% back as reward points on select PhonePe categories', '5% on select online brands', '1% on scan-and-pay'] },
  { id: 'card-hdfc-phonepe-uno', name: 'PhonePe HDFC Bank Uno Credit Card', category: 'Digital & UPI', finish: 'sky', network: '',
    tagline: 'Rewards on PhonePe and online brands.', benefitThemes: ['2% back as reward points on select PhonePe categories', '1% on select online brands', '1% on scan-and-pay'] },

  // Premium & lifestyle
  { id: 'card-hdfc-regalia-gold', name: 'Regalia Gold Credit Card', category: 'Premium', finish: 'gold', network: '', popular: true, fee: '₹2,500', waiver: 'Spend ₹4 lakh in a year',
    tagline: 'Lifestyle and travel benefits.', benefitThemes: ['5x reward points on top brands', 'Complimentary memberships and lounge access', 'Gift vouchers on milestone spends'] },
  { id: 'card-hdfc-regalia', name: 'Regalia Credit Card', category: 'Premium', finish: 'burgundy', network: '', fee: '₹2,500',
    tagline: 'Rewards with travel comforts.', benefitThemes: ['15,000 bonus points on ₹8 lakh yearly spends', 'Domestic and international lounge access', '24x7 concierge'] },
  { id: 'card-hdfc-regalia-first', name: 'Regalia First Credit Card', category: 'Premium', finish: 'burgundy', network: '',
    tagline: 'Premium dining and travel perks.', benefitThemes: ['Up to 15% off at partner restaurants', 'Insurance cover', 'Priority Pass membership'] },
  { id: 'card-hdfc-diners-privilege', name: 'Diners Club Privilege Credit Card', category: 'Premium', finish: 'black', network: 'Diners Club', popular: true, fee: '₹1,000', waiver: 'Spend ₹3 lakh in a year',
    tagline: 'Movies, food delivery and lounges.', benefitThemes: ['Buy-one-get-one on BookMyShow', '5x points on Swiggy and Zomato', '8 free lounge visits worldwide'] },
  { id: 'card-hdfc-diners-black', name: 'Diners Club Black Credit Card', category: 'Premium', finish: 'black', network: 'Diners Club',
    tagline: 'Memberships and unlimited lounges.', benefitThemes: ['Club Marriott and other memberships', 'Up to 10x points on SmartBuy', 'Unlimited lounge access'] },
  { id: 'card-hdfc-diners-black-metal', name: 'Diners Club Black Metal Edition', category: 'Premium', finish: 'metal', network: 'Diners Club', fee: '₹10,000', inviteOnly: true,
    tagline: 'Super-premium metal card.', benefitThemes: ['10,000 bonus points on ₹4 lakh quarterly spends', '6 complimentary golf games', 'Unlimited lounge access'] },
  { id: 'card-hdfc-infinia-metal', name: 'INFINIA Metal Edition', category: 'Premium', finish: 'metal', network: '', inviteOnly: true,
    tagline: 'HDFC Bank’s top super-premium card.', benefitThemes: ['Club Marriott membership', 'ITC Hotels stay and dining benefits', 'Personal concierge'] },
  { id: 'card-hdfc-diners-premium', name: 'Diners Club Premium Credit Card', category: 'Premium', finish: 'navy', network: 'Diners Club',
    tagline: 'Lounges and strong insurance cover.', benefitThemes: ['Lounge access at 1,000+ locations worldwide', 'Insurance cover up to ₹1 crore', 'Up to 5% cashback on SmartBuy'] },
  { id: 'card-hdfc-diners-rewardz', name: 'Diners Club Rewardz Credit Card', category: 'Rewards', finish: 'navy', network: 'Diners Club',
    tagline: 'Rewards with SmartBuy savings.', benefitThemes: ['Up to 5% cashback on SmartBuy', '1,000 welcome and renewal points', '24x7 concierge'] },
  { id: 'card-hdfc-doctors-regalia', name: 'Doctor’s Regalia Credit Card', category: 'Premium', finish: 'burgundy', network: '',
    tagline: 'Made for doctors.', benefitThemes: ['Insurance cover up to ₹20 lakh', '15,000 bonus points on ₹8 lakh yearly spends', 'Complimentary lounge access'] },
  { id: 'card-hdfc-doctors-superia', name: 'Doctor’s Superia Credit Card', category: 'Rewards', finish: 'teal', network: '',
    tagline: 'Rewards for doctors.', benefitThemes: ['3 reward points per ₹200', '50% more points on dining', 'Welcome and renewal benefits'] },

  // Travel
  { id: 'card-hdfc-diners-clubmiles', name: 'Diners ClubMiles Credit Card', category: 'Travel', finish: 'navy', network: 'Diners Club',
    tagline: 'Travel rewards and lounges.', benefitThemes: ['Up to 6 complimentary lounge visits', '₹1 crore air accident cover', 'Up to 15% off at partner restaurants'] },
  { id: 'card-hdfc-superia', name: 'Superia Credit Card', category: 'Travel', finish: 'sky', network: '',
    tagline: 'Savings on domestic flights.', benefitThemes: ['Flight savings with Air India', 'Welcome and renewal benefits', '50% extra points on dining'] },
  { id: 'card-hdfc-visa-signature', name: 'Visa Signature Credit Card', category: 'Travel', finish: 'navy', network: 'Visa',
    tagline: 'Lounges and travel comforts.', benefitThemes: ['Access to 600+ lounges', '2 reward points per ₹200', 'Fuel surcharge waiver up to ₹250'] },
  { id: 'card-hdfc-world-mastercard', name: 'World MasterCard Credit Card', category: 'Travel', finish: 'black', network: 'Mastercard',
    tagline: 'Priority Pass for frequent flyers.', benefitThemes: ['Priority Pass membership', 'Up to 3 add-on cards', '2 reward points per ₹200'] },
  { id: 'card-hdfc-all-miles', name: 'All Miles Credit Card', category: 'Travel', finish: 'sky', network: '',
    tagline: 'Earn miles on every spend.', benefitThemes: ['Access to 600+ premium lounges', '3 reward points per ₹150', 'Fuel surcharge waiver'] },
  { id: 'card-hdfc-intermiles-diners', name: 'InterMiles HDFC Bank Diners Club Credit Card', category: 'Travel', finish: 'black', network: 'Diners Club',
    tagline: 'InterMiles with premium travel perks.', benefitThemes: ['Up to 25,000 InterMiles welcome bonus', 'Free Gold tier', '₹5,000 flight and hotel vouchers'] },
  { id: 'card-hdfc-intermiles-signature', name: 'InterMiles HDFC Bank Signature Credit Card', category: 'Travel', finish: 'navy', network: 'Visa',
    tagline: 'Earn InterMiles on everyday spends.', benefitThemes: ['Up to 8,000 InterMiles welcome bonus', '6 InterMiles per ₹150', 'Free Silver tier'] },
  { id: 'card-hdfc-intermiles-platinum', name: 'InterMiles HDFC Bank Platinum Credit Card', category: 'Travel', finish: 'silver', network: '',
    tagline: 'A starter InterMiles card.', benefitThemes: ['Up to 3,000 InterMiles welcome bonus', '8 domestic lounge visits', 'Up to 20% dining savings'] },
  { id: 'card-hdfc-jetprivilege', name: 'JetPrivilege HDFC Bank Select / Titanium', category: 'Travel', finish: 'silver', network: '',
    tagline: 'Airline rewards card.', benefitThemes: ['Welcome and renewal benefits worth ₹250', 'Fuel surcharge waiver', 'Add-on cards'] },

  // Fuel
  { id: 'card-hdfc-indianoil', name: 'IndianOil HDFC Bank Credit Card', category: 'Fuel', finish: 'orange', network: '', popular: true, fee: '₹500', waiver: 'Spend ₹50,000 in a year',
    tagline: 'Free fuel on your everyday spends.', benefitThemes: ['Up to 50 litres of free fuel a year', '5% fuel points at IndianOil outlets', '5% on groceries and bill payments'] },

  // Co-branded & shopping
  { id: 'card-hdfc-tata-neu-infinity', name: 'Tata Neu Infinity HDFC Bank Credit Card', category: 'Co-branded', finish: 'purple', network: '', popular: true, fee: '₹1,499', waiver: 'Spend ₹3 lakh in a year',
    tagline: 'NeuCoins on Tata brands.', benefitThemes: ['5% back as NeuCoins on Tata Neu and partner brands', 'Extra 5% on selected spends', '1.5% on other non-UPI spends'] },
  { id: 'card-hdfc-tata-neu-plus', name: 'Tata Neu Plus HDFC Bank Credit Card', category: 'Co-branded', finish: 'purple', network: '', fee: '₹499', waiver: 'Spend ₹1 lakh in a year',
    tagline: 'A starter Tata Neu card.', benefitThemes: ['2% back as NeuCoins on Tata brands', 'Extra 5% on selected spends', '1% on other non-UPI spends'] },
  { id: 'card-hdfc-swiggy', name: 'Swiggy HDFC Bank Credit Card', category: 'Co-branded', finish: 'orange', network: '', popular: true, fee: '₹500', waiver: 'Spend ₹2 lakh in a year',
    tagline: 'Cashback on food and online shopping.', benefitThemes: ['10% cashback on the Swiggy app', '5% cashback on online brands like Amazon and Flipkart', '3 months of Swiggy One'] },
  { id: 'card-hdfc-swiggy-ornge', name: 'Swiggy Ornge HDFC Bank Credit Card', category: 'Co-branded', finish: 'orange', network: '', fee: '₹500', waiver: 'Spend ₹1.5 lakh in a year',
    tagline: 'A year of Swiggy One included.', benefitThemes: ['12 months of Swiggy One on activation', '5% cashback on Swiggy and select online spends', '1% on other spends'] },
  { id: 'card-hdfc-swiggy-blck', name: 'Swiggy BLCK HDFC Bank Credit Card', category: 'Co-branded', finish: 'black', network: '', fee: '₹1,000 (waived on ₹75,000 spends in 90 days)', waiver: 'Spend ₹2 lakh in a year',
    tagline: 'Premium Swiggy card.', benefitThemes: ['3 months of Swiggy BLCK membership', 'Cashback on Swiggy'] },
  { id: 'card-hdfc-marriott-bonvoy', name: 'Marriott Bonvoy HDFC Bank Credit Card', category: 'Co-branded', finish: 'burgundy', network: '', fee: '₹3,000',
    tagline: 'Hotel stays and elite status.', benefitThemes: ['Complimentary Marriott hotel stay', 'Up to 15,000 points a year', 'Silver Elite status'] },
  { id: 'card-hdfc-irctc', name: 'IRCTC HDFC Bank Credit Card', category: 'Co-branded', finish: 'navy', network: '', popular: true, fee: '₹500', waiver: 'Spend ₹1.5 lakh in a year',
    tagline: 'Rewards on train bookings.', benefitThemes: ['5 reward points on IRCTC website and app', '₹500 gift voucher', 'IRCTC executive lounge access'] },
  { id: 'card-hdfc-shoppers-stop-black', name: 'Shoppers Stop Black HDFC Bank Credit Card', category: 'Co-branded', finish: 'black', network: '', fee: '₹4,500',
    tagline: 'Top rewards at Shoppers Stop.', benefitThemes: ['7% reward points at Shoppers Stop', '₹1,500 welcome voucher', 'Black membership'] },
  { id: 'card-hdfc-shoppers-stop', name: 'Shoppers Stop HDFC Bank Credit Card', category: 'Co-branded', finish: 'rose', network: '', fee: '₹299',
    tagline: 'Rewards at Shoppers Stop.', benefitThemes: ['3% reward points at Shoppers Stop', '₹500 welcome voucher', 'Silver Edge membership'] },

  // Business
  { id: 'card-hdfc-pine-labs', name: 'Pine Labs HDFC Bank Credit Card', category: 'Business', finish: 'teal', network: '',
    tagline: 'Rewards on business essentials.', benefitThemes: ['Up to 5% reward points on business essentials', 'Up to 50 free credit days', '2,500 milestone points'] },
  { id: 'card-hdfc-regalia-activ', name: 'Regalia Activ HDFC Bank Credit Card', category: 'Business', finish: 'gold', network: '',
    tagline: 'Premium card for business owners.', benefitThemes: ['Up to 8 airport lounge visits', '10,000 bonus points on ₹5 lakh spends', '4 points per ₹150 on retail spends'] },
];

/** Other HDFC Bank business cards (listed on HDFC's site without details) */
export const otherBusinessCards = ['BizBlack Metal Edition', 'BizFirst', 'BizGrow', 'BizPower', 'GIGA Business', 'Business Regalia', 'Business MoneyBack', 'Business Freedom', 'UPI RuPay Biz'];

export const articles = [
  { id: 'article-credit-score', tag: 'Credit', title: 'What is a credit score?', mins: 3, tone: 'ice',
    body: ['A credit score is a 3-digit number that shows how well you repay loans and card bills. Lenders look at it before giving you a loan.', 'To keep it healthy: pay every EMI and card bill on time, don’t use your full card limit, and don’t apply for many loans at once.', 'You can get your credit report from credit bureaus. If you see a mistake, report it to the bureau and to the lender.'] },
  { id: 'article-personal-eligibility', tag: 'Personal loans', title: 'Will I get a personal loan?', mins: 3, tone: 'sand',
    body: ['Lenders mainly look at four things: your income, how steady your job is, the EMIs you already pay, and your credit score.', 'The less of your income that goes to EMIs today, the better your chances for a new loan.', 'Every lender has its own rules. An online check gives you a rough idea, not a promise. The lender decides.'] },
  { id: 'article-business-finance', tag: 'Business', title: 'Which business loan is right for me?', mins: 4, tone: 'sky',
    body: ['Need money for day-to-day costs like stock or paying suppliers? Look at a working capital loan. Buying a machine or opening a new shop? A term loan may suit you better.', 'Pick a repayment period that matches how long the thing you buy will last. Plan your EMIs on a normal month, not your best month.', 'Keep your GST returns, bank statements and accounts ready. Lenders usually ask for them.'] },
  { id: 'article-securities-loan', tag: 'Investments', title: 'Loan against shares and mutual funds: how it works', mins: 4, tone: 'ice',
    body: ['Instead of selling your shares or mutual funds, you can pledge them to a lender and get a loan. They stay in your name.', 'You can usually borrow only a part of their value. If prices fall a lot, the lender may ask you to repay some money or pledge more.', 'Once you repay, the pledge is removed. Some lenders give a credit limit where you pay interest only on what you use.'] },
  { id: 'article-card-management', tag: 'Credit cards', title: 'Using a credit card the smart way', mins: 3, tone: 'blush',
    body: ['Pay your full bill by the due date and you pay no interest on your purchases. If you pay only the minimum, interest is added on the rest.', 'Turn on bill reminders or auto-pay. Check your statement every month for anything you don’t recognise.', 'Before you apply, read the bank’s “Most Important Terms and Conditions” (MITC). It lists every fee.'] },
  { id: 'article-responsible', tag: 'Borrowing', title: 'Borrow smart: 5 simple rules', mins: 3, tone: 'sand',
    body: ['Borrow only for a clear need, and only what you can repay easily along with your other EMIs.', 'Before you say yes, read the Key Fact Statement (KFS). It shows the full yearly cost (APR), all fees and your EMI dates.', 'For digital loans, lenders must give you a few days to cancel without a penalty, if you return the money. Check the exact days in your KFS.'] },
] as const;

export const faqs: { group: string; q: string; a: string }[] = [
  { group: 'Personal loans', q: 'Who gives me the loan — DigiKarz or a bank?', a: 'A bank or NBFC regulated by the RBI gives you the loan. DigiKarz is the online platform that connects you to them. You’ll see the lender’s name before you say yes.' },
  { group: 'Personal loans', q: 'What can I use a personal loan for?', a: 'For most personal needs, like travel, a home makeover, studies or medical bills. The lender may ask what it’s for.' },
  { group: 'Business loans', q: 'What kind of business loans can I get?', a: 'Loans for day-to-day business costs and loans to grow your business. What’s available depends on each lender.' },
  { group: 'Loan against investments', q: 'What can I pledge for a loan?', a: 'Shares in your demat account, mutual fund units, and some insurance policies (usually endowment or money-back plans with a surrender value). The lender has a list of what it accepts.' },
  { group: 'Loan against investments', q: 'Do I lose my shares or mutual funds?', a: 'No. They stay in your name and you still get dividends. You just can’t sell them while they are pledged. Once you repay, the pledge is removed.' },
  { group: 'Loan against investments', q: 'What if the market falls?', a: 'If the value of what you pledged drops a lot, the lender may ask you to pay back part of the loan or pledge more. If you don’t, the lender can sell some of your pledged investments.' },
  { group: 'Credit cards', q: 'Which credit cards can I apply for?', a: 'We will only show real cards from banks we work with, with their confirmed benefits. The cards on the site right now are samples.' },
  { group: 'Eligibility', q: 'Is the eligibility check an approval?', a: 'No. It’s a rough guide based on the numbers you enter. The lender decides after checking your details.' },
  { group: 'Eligibility', q: 'Will checking eligibility lower my credit score?', a: 'No. Our quick check doesn’t look at your credit report. When you actually apply, the lender may check it, but only after asking you.' },
  { group: 'Documents', q: 'What documents will I need?', a: 'Usually ID proof, address proof, PAN, recent bank statements and income proof. For business loans, also business registration and GST or tax papers. The lender gives the final list.' },
  { group: 'Repayment', q: 'How do I repay?', a: 'You pay the lender directly, usually by auto-debit from your bank account, on the dates in your loan papers.' },
  { group: 'Repayment', q: 'What is a Key Fact Statement (KFS)?', a: 'A short summary the lender gives you before you sign. It shows the yearly cost of the loan (APR), all fees, your EMI dates, the days you can cancel, and who to contact for complaints.' },
  { group: 'Tracking', q: 'How do I track my application?', a: 'You’ll get an application number. Enter it on the Track Application page, or log in to see updates.' },
];

export const partnersPlaceholder = 6; // number of empty partner slots shown until partners are verified
