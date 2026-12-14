import { Linkedin, Instagram, Twitter, Youtube, Mail, Phone, MapPin } from 'lucide-react';
import { Link } from '../lib/router';
import { GatewayLineArt } from './Art';
import { Logo } from './Nav';
import { PlaceholderTag } from './ui';

const cols = [
  { title: 'Financial products', links: [['personal-loan', 'Personal Loan'], ['business-loan', 'Business Loan'], ['loan-against-securities', 'Loan Against Investments'], ['credit-cards', 'Credit Cards'], ['calculators', 'Calculators'], ['eligibility', 'Check Eligibility']] },
  { title: 'Customer support', links: [['apply', 'Apply Online'], ['track', 'Track Application'], ['contact', 'Contact Us'], ['grievance', 'Grievance Redressal'], ['home#faq', 'FAQs']] },
  { title: 'Company', links: [['about', 'About Us'], ['privacy', 'Privacy Policy'], ['terms', 'Terms and Conditions'], ['grievance', 'Lending Partner Disclosures'], ['terms', 'Digital Lending Disclosures']] },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t hairline bg-gradient-to-b from-ivory to-ice/60 pt-12">
      <GatewayLineArt className="pointer-events-none absolute bottom-0 left-1/2 w-[min(1100px,140vw)] -translate-x-1/2 text-navy/[.07]" />
      <div className="wrap relative">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-sm text-[15px] text-charcoal/70">
              Personal loans, business loans, loans against investments and credit cards, all online. Loans come only from RBI-regulated banks and NBFCs.
            </p>
            <ul className="mt-6 grid gap-3 text-[15px] text-charcoal/80">
              <li className="flex items-center gap-3"><Mail className="size-4 text-gold-dark" aria-hidden />Support email: to be added</li>
              <li className="flex items-center gap-3"><Phone className="size-4 text-gold-dark" aria-hidden />Helpline: to be added</li>
              <li className="flex items-center gap-3"><MapPin className="size-4 text-gold-dark" aria-hidden />Registered office: to be added</li>
            </ul>
            <div className="mt-6 flex gap-2" aria-label="Social media (links to be added)">
              {[Linkedin, Instagram, Twitter, Youtube].map((I, i) => (
                <span key={i} className="inline-flex size-11 items-center justify-center rounded-full bg-white text-navy shadow-soft" title="Link to be added"><I className="size-[18px]" aria-hidden /></span>
              ))}
            </div>
          </div>
          <div className="grid gap-10 sm:grid-cols-3">
            {cols.map((c) => (
              <div key={c.title}>
                <h3 className="font-sans text-[14px] font-bold text-navy">{c.title}</h3>
                <ul className="mt-4 grid gap-2.5">
                  {c.links.map(([to, l]) => (
                    <li key={l}>
                      {to.includes('#') ? (
                        <a href={`#${to.split('#')[0]}`} onClick={(e) => { e.preventDefault(); location.hash = 'home'; setTimeout(() => document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' }), 350); }} className="text-[15px] text-charcoal/70 transition-colors hover:text-navy">{l}</a>
                      ) : (
                        <Link to={to} className="text-[15px] text-charcoal/70 transition-colors hover:text-navy">{l}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 rounded-[28px] bg-white/80 p-6 shadow-soft backdrop-blur md:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-sans text-[15px] font-bold text-navy">Important information about loans</h3>
            <PlaceholderTag>Details to be confirmed before launch</PlaceholderTag>
          </div>
          <div className="mt-4 grid gap-4 text-[14px] leading-relaxed text-charcoal/75 md:grid-cols-2">
            <p>
              <strong className="text-charcoal">What we do.</strong> DigiKarz is a digital platform of Arham Money Advisory Services LLP that connects you with lenders. Where applicable, we act as a Lending Service Provider (LSP) for them. We don’t lend money ourselves and we don’t approve loans. Our company and registration details will be shown here.
            </p>
            <p>
              <strong className="text-charcoal">Who gives the loan.</strong> Every loan comes from an RBI-regulated bank or NBFC. Its name is in your Key Fact Statement. You repay the lender directly. Our list of lenders will be shown here once confirmed.
            </p>
            <p>
              <strong className="text-charcoal">Estimates only.</strong> Eligibility results and EMI numbers on this website are rough guides, not loan offers. The lender decides the final terms and approval.
            </p>
            <p>
              <strong className="text-charcoal">Complaints.</strong> Contact our complaints officer through the <Link to="grievance" className="font-semibold text-navy underline decoration-gold underline-offset-4">Grievance Redressal</Link> page. If it isn’t solved, you can complain to the RBI Ombudsman.
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-4 py-7 text-[13px] text-charcoal/60">
          <p>© {new Date().getFullYear()} DigiKarz. Powered by Arham Money Advisory Services LLP. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <Link to="privacy" className="hover:text-navy">Privacy</Link>
            <Link to="terms" className="hover:text-navy">Terms</Link>
            <Link to="grievance" className="hover:text-navy">Grievance Redressal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
