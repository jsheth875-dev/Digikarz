import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { Btn } from './ui';

export const navItems = [
  { to: 'home', label: 'Home' },
  { to: 'personal-loan', label: 'Personal Loan' },
  { to: 'business-loan', label: 'Business Loan' },
  { to: 'loan-against-securities', label: 'Loan Against Investments' },
  { to: 'credit-cards', label: 'Credit Cards' },
  { to: 'calculators', label: 'Calculators' },
];

export const TAGLINE = 'नए भारत की नई शुरुआत';

export const BRAND = 'DigiKarz';
export const LEGAL_ENTITY = 'Arham Money Advisory Services LLP';

/** DigiKarz mark: a "D" with a rising gold arrow inside and a digital pixel trail */
export function LogoMark({ size = 38, light = false }: { size?: number; light?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="flex-none">
      <defs>
        <linearGradient id="dk-g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#A88A50" /><stop offset=".55" stopColor="#E8D5A8" /><stop offset="1" stopColor="#C6A76D" /></linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={light ? '#FAF9F6' : '#0B1F3F'} />
      <rect x="5.5" y="12" width="3" height="3" rx=".6" fill="#4C7BC4" opacity=".55" />
      <rect x="5.5" y="18.5" width="3" height="3" rx=".6" fill="#4C7BC4" opacity=".8" />
      <rect x="5.5" y="25" width="3" height="3" rx=".6" fill="#4C7BC4" />
      <path d="M12 9.5 H20.5 a10.5 10.5 0 0 1 0 21 H12 Z" fill="none" stroke={light ? '#0B1F3F' : '#FFFFFF'} strokeWidth="3" strokeLinejoin="round" />
      <path d="M15.5 25.5 L19 21.5 L21.6 24 L26 18.6" fill="none" stroke="url(#dk-g)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22.6 17.6 L27 17.4 L26.8 21.8 Z" fill="url(#dk-g)" />
    </svg>
  );
}

export function Logo({ light = false, tagline = false, powered = true }: { light?: boolean; tagline?: boolean; powered?: boolean }) {
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <span className="inline-flex items-center gap-2.5">
        <LogoMark light={light} />
        <span className="flex flex-col">
          <span className={`whitespace-nowrap text-[24px] font-extrabold leading-none tracking-[-0.02em] ${light ? 'text-ivory' : 'text-navy'}`} style={{ fontWeight: 800 }}>
            Digi<span className="gold-text">Karz</span>
          </span>
          {powered && <span className={`mt-[3px] whitespace-nowrap text-[9.5px] font-medium leading-none ${light ? 'text-ivory/70' : 'text-charcoal/55'}`}>Powered by {LEGAL_ENTITY}</span>}
        </span>
      </span>
      {tagline && (
        <span lang="hi" className="ml-1 inline-block -skew-x-12 bg-navy px-2.5 py-[3px] text-[12px] leading-none text-[#E8D5A8]" style={{ fontFamily: '"Mukta", "Noto Sans Devanagari", sans-serif', fontWeight: 600 }}>
          <span className="inline-block skew-x-12">{TAGLINE}</span>
        </span>
      )}
    </span>
  );
}

export default function Nav() {
  const { route } = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on(); addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  useEffect(() => setOpen(false), [route]);
  const active = (to: string) => route === to || (to === 'credit-cards' && route.startsWith('card-')) || (to === 'calculators' && (route.startsWith('calc-') || route === 'emi-calculator'));

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-5 md:pt-4">
      <nav
        aria-label="Primary"
        className={`mx-auto flex max-w-[1320px] items-center justify-between gap-4 rounded-full px-4 py-2.5 transition-all duration-500 md:px-6 ${scrolled || open ? 'glass shadow-[0_10px_40px_-15px_rgba(17,26,44,.25)]' : 'bg-transparent'}`}
      >
        <Link to="home" aria-label="DigiKarz home"><Logo /></Link>
        <ul className="ml-auto hidden items-center gap-1 xl:flex">
          {navItems.slice(1).map((n) => (
            <li key={n.to}>
              <Link to={n.to} className={`relative whitespace-nowrap rounded-full px-2.5 py-2 text-[14px] font-medium transition-colors ${active(n.to) ? 'text-navy' : 'text-charcoal/70 hover:text-navy'}`}>
                {n.label}
                {active(n.to) && <motion.span layoutId="nav-dot" className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded bg-gold" />}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 xl:ml-3 xl:border-l xl:border-charcoal/10 xl:pl-4">
          <Link to="login" className="hidden min-h-11 items-center rounded-full px-4 text-[14px] font-semibold text-navy hover:bg-ice sm:inline-flex">Login</Link>
          <span className="hidden sm:inline-flex"><Btn to="apply" icon={false} className="!min-h-11 !px-5 whitespace-nowrap">Apply Now</Btn></span>
          <button className="inline-flex size-11 items-center justify-center rounded-full text-navy hover:bg-ice xl:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="glass mx-auto mt-2 max-w-[1320px] rounded-[28px] p-4 shadow-[0_20px_60px_-20px_rgba(17,26,44,.3)] xl:hidden">
            <ul className="grid gap-1">
              {[...navItems, { to: 'track', label: 'Track Application' }, { to: 'login', label: 'Login' }].map((n) => (
                <li key={n.to}><Link to={n.to} className={`block rounded-2xl px-4 py-3 text-[16px] font-medium ${active(n.to) ? 'bg-ice text-navy' : 'text-charcoal hover:bg-white'}`}>{n.label}</Link></li>
              ))}
            </ul>
            <div className="mt-3 sm:hidden"><Btn to="apply" className="w-full">Apply Now</Btn></div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
