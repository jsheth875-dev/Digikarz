# DigiKarz — website (powered by Arham Money Advisory Services LLP)

React 18 + TypeScript + Tailwind CSS v4 + Framer Motion + GSAP + Lucide.

    npm install
    npm run dev      # local dev server
    npm run build    # type-check + production build (dist/index.html, single file)

## Structure
- `src/App.tsx` — routes and page transitions
- `src/lib/router.tsx` — hash router (swap for react-router with real paths on your domain)
- `src/lib/api.ts` — every backend call. All return "not connected" until wired to your LSP / lender APIs.
- `src/lib/finance.ts` — EMI and indicative-eligibility maths
- `src/data/content.ts` — cards, articles, FAQs (move to a CMS)
- `src/components/` — Nav, Footer, hero, sections, EMI calculator, eligibility checker, 3D cards, rendered scenes
- `src/pages/` — loan pages, card marketplace + detail, application journey, legal and support pages

## Before launch
- Replace rendered scenes in `components/Art.tsx` with licensed photography (WebP/AVIF, `loading="lazy"`).
- Fill every "to be added / to be confirmed" item: legal entity, LSP role, lending partners + RBI registration,
  grievance officer, contact details, social links, verified card products.
- Have legal/compliance review Privacy, Terms and Grievance pages.
- Wire `lib/api.ts`; keep PAN/Aadhaar/documents out of browser storage.
