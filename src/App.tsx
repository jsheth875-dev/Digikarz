import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { RouterProvider, useRouter } from './lib/router';
import Nav from './components/Nav';
import Footer from './components/Footer';
import HomeHero from './components/HomeHero';
import { CalculatorHub, CalculatorsPage, CalcPage } from './pages/Calculators';
import { calcs } from './lib/calcs';
import { Products, EligibilitySection, EmiSection, HowItWorks, WhyBento, CardShowcase, LifestyleBanner, Partners, Knowledge, Faq } from './components/sections';
import LoanPage from './pages/Loans';
import { CardsPage, CardDetail } from './pages/Cards';
import Apply from './pages/Apply';
import { EmiPage, EligibilityPage, TrackPage, AboutPage, ContactPage, LoginPage, PrivacyPage, TermsPage, GrievancePage, ArticlePage, NotFound } from './pages/Misc';
import { cards, articles } from './data/content';

const titles: Record<string, string> = {
  home: 'DigiKarz', 'personal-loan': 'Personal Loan', 'business-loan': 'Business Loan', 'loan-against-securities': 'Loan Against Shares, Mutual Funds & Insurance', 'apply-securities': 'Apply', 'apply-business': 'Apply', 'credit-cards': 'Credit Cards',
  'emi-calculator': 'EMI Calculator', eligibility: 'Check Eligibility', apply: 'Apply', track: 'Track Application', about: 'About Us',
  contact: 'Contact Us', login: 'Login', privacy: 'Privacy Policy', terms: 'Terms and Conditions', grievance: 'Grievance Redressal',
};

function Home() {
  return (<><HomeHero /><Products /><EligibilitySection /><EmiSection /><CalculatorHub /><HowItWorks /><WhyBento /><CardShowcase /><LifestyleBanner /><Partners /><Knowledge /><Faq /></>);
}

function Page({ route }: { route: string }) {
  if (route === 'home') return <Home />;
  if (route === 'personal-loan') return <LoanPage kind="personal" />;
  if (route === 'business-loan') return <LoanPage kind="business" />;
  if (route === 'loan-against-securities') return <LoanPage kind="securities" />;
  if (route === 'apply-securities') return <Apply initialProduct="securities" />;
  if (route === 'apply-business') return <Apply initialProduct="business" />;
  if (route === 'calculators') return <CalculatorsPage />;
  if (calcs.some((c) => c.id === route)) return <CalcPage key={route} id={route} />;
  if (route === 'credit-cards') return <CardsPage />;
  const card = cards.find((c) => c.id === route); if (card) return <CardDetail card={card} />;
  if (articles.some((a) => a.id === route)) return <ArticlePage id={route} />;
  const map: Record<string, (p: any) => JSX.Element> = {
    'emi-calculator': EmiPage, eligibility: EligibilityPage, apply: Apply, track: TrackPage, about: AboutPage, contact: ContactPage,
    login: LoginPage, privacy: PrivacyPage, terms: TermsPage, grievance: GrievancePage,
  };
  const C = map[route]; return C ? <C /> : <NotFound />;
}

function Shell() {
  const { route } = useRouter();
  const reduce = useReducedMotion();
  useEffect(() => {
    const card = cards.find((c) => c.id === route), art = articles.find((a) => a.id === route);
    const t = titles[route] || card?.name || art?.title || calcs.find((c) => c.id === route)?.title || (route === 'calculators' ? 'Calculators' : 'DigiKarz');
    document.title = route === 'home' ? 'DigiKarz — Loans and Credit Cards' : `${t} · DigiKarz`;
  }, [route]);
  return (
    <>
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-navy focus:px-5 focus:py-3 focus:text-ivory">Skip to content</a>
      <Nav />
      <AnimatePresence mode="wait">
        <motion.main id="main" tabIndex={-1} key={route} className="outline-none"
          initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
          <Page route={route} />
        </motion.main>
      </AnimatePresence>
      <Footer />
    </>
  );
}

function Loader({ done }: { done: boolean }) {
  return (
    <AnimatePresence>
      {!done && (
        <motion.div className="fixed inset-0 z-[200] grid place-items-center bg-ivory" exit={{ opacity: 0, transition: { duration: .6 } }} aria-hidden>
          <div className="text-center">
            <motion.p className="serif text-[42px] font-semibold text-navy" initial={{ opacity: 0, letterSpacing: '.2em' }} animate={{ opacity: 1, letterSpacing: '0em' }} transition={{ duration: 1 }}>
              Digi<span className="gold-text">Karz</span>
            </motion.p>
            <div className="mx-auto mt-5 h-px w-40 overflow-hidden bg-gold/20"><motion.div className="h-full bg-gold" initial={{ x: '-100%' }} animate={{ x: '0%' }} transition={{ duration: 1, ease: 'easeInOut' }} /></div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(!!reduce);
  useEffect(() => { const t = setTimeout(() => setReady(true), 1100); return () => clearTimeout(t); }, []);
  return (
    <RouterProvider>
      <Loader done={ready} />
      <Shell />
    </RouterProvider>
  );
}
