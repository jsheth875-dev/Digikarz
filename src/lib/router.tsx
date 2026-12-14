import { createContext, useContext, useEffect, useState, type ReactNode, type MouseEvent, type AnchorHTMLAttributes } from 'react';

/**
 * Hash router using plain #name routes (e.g. #personal-loan, #card-cashback-select).
 * Swap for react-router with real paths when deployed on your own domain.
 */
const read = () => (typeof window === 'undefined' ? '' : decodeURIComponent(window.location.hash.replace(/^#/, ''))) || 'home';

const Ctx = createContext<{ route: string; go: (r: string) => void }>({ route: 'home', go: () => {} });

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => { setRoute(read()); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); }, [route]);
  const go = (r: string) => {
    if (r === route) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    window.location.hash = r;
  };
  return <Ctx.Provider value={{ route, go }}>{children}</Ctx.Provider>;
}

export const useRouter = () => useContext(Ctx);

export function Link({ to, children, onClick, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { go } = useRouter();
  return (
    <a
      href={`#${to}`}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => { e.preventDefault(); onClick?.(e); go(to); }}
      {...rest}
    >
      {children}
    </a>
  );
}
