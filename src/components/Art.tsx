/**
 * Rendered scenes (SVG + CSS) used in place of photography in this preview.
 * Each scene sits in a fixed-ratio frame so it can be swapped 1:1 for licensed
 * WebP/AVIF photography: <picture><source type="image/avif" …><img loading="lazy" …></picture>
 */
import type { ReactNode } from 'react';

export function Frame({ children, ratio = '4/3', className = '', label }: { children: ReactNode; ratio?: string; className?: string; label: string }) {
  return (
    <div role="img" aria-label={label} className={`relative overflow-hidden ${className}`} style={{ aspectRatio: ratio }}>
      {children}
    </div>
  );
}

const Defs = ({ id }: { id: string }) => (
  <defs>
    <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#F3E3BC" /><stop offset=".45" stopColor="#C6A76D" /><stop offset=".7" stopColor="#8C6F3C" /><stop offset="1" stopColor="#E2C98F" />
    </linearGradient>
    <linearGradient id={`${id}-em`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#24497F" /><stop offset="1" stopColor="#06142A" />
    </linearGradient>
    <filter id={`${id}-blur`}><feGaussianBlur stdDeviation="6" /></filter>
    <filter id={`${id}-soft`}><feGaussianBlur stdDeviation="14" /></filter>
  </defs>
);

/** Personal loan: arched window, a calm interior, horizon and a plane trail */
export function InteriorScene() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Defs id="in" />
      <defs>
        <linearGradient id="in-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F7E9D3" /><stop offset=".6" stopColor="#F4D7B9" /><stop offset="1" stopColor="#E9C7A6" /></linearGradient>
        <linearGradient id="in-wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#F3EEE2" /><stop offset="1" stopColor="#E8E0CF" /></linearGradient>
        <linearGradient id="in-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D9CDB6" /><stop offset="1" stopColor="#BFAF92" /></linearGradient>
        <radialGradient id="in-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FFF6E2" /><stop offset="1" stopColor="#FFF6E2" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="400" height="300" fill="url(#in-wall)" />
      <path d="M120 230 V110 a80 80 0 0 1 160 0 V230 Z" fill="url(#in-sky)" />
      <circle cx="235" cy="150" r="60" fill="url(#in-sun)" />
      <path d="M120 200 Q170 188 200 196 T280 192 V230 H120 Z" fill="#A9B9CF" opacity=".6" />
      <path d="M120 212 Q180 204 230 210 T280 208 V230 H120 Z" fill="#7E92AE" opacity=".55" />
      <path d="M150 120 q40 -20 90 -30" stroke="#fff" strokeWidth="1.2" fill="none" strokeDasharray="3 4" opacity=".9" />
      <path d="M240 89 l9 -3 -4 6z" fill="#fff" />
      <path d="M120 230 V110 a80 80 0 0 1 160 0 V230" fill="none" stroke="url(#in-gold)" strokeWidth="4" />
      <line x1="200" y1="30" x2="200" y2="230" stroke="url(#in-gold)" strokeWidth="2" opacity=".8" />
      <rect y="230" width="400" height="70" fill="url(#in-floor)" />
      <ellipse cx="200" cy="268" rx="150" ry="14" fill="#000" opacity=".12" filter="url(#in-blur)" />
      {/* sofa */}
      <rect x="70" y="214" width="260" height="44" rx="18" fill="url(#in-em)" />
      <rect x="84" y="196" width="232" height="34" rx="14" fill="#1E3D6E" />
      <rect x="92" y="200" width="104" height="26" rx="10" fill="#24497F" />
      <rect x="204" y="200" width="104" height="26" rx="10" fill="#24497F" />
      <rect x="76" y="256" width="8" height="12" rx="2" fill="url(#in-gold)" /><rect x="316" y="256" width="8" height="12" rx="2" fill="url(#in-gold)" />
      {/* lamp */}
      <line x1="350" y1="120" x2="350" y2="262" stroke="url(#in-gold)" strokeWidth="3" />
      <path d="M330 120 h40 l-8 -26 h-24z" fill="#F7EFDE" stroke="#C6A76D" />
      <ellipse cx="350" cy="264" rx="16" ry="4" fill="url(#in-gold)" />
      {/* plant */}
      <rect x="28" y="232" width="26" height="30" rx="4" fill="#F7EFDE" stroke="#C6A76D" />
      {[...Array(6)].map((_, i) => <path key={i} d={`M41 232 q${-22 + i * 9} -40 ${-14 + i * 6} -70`} stroke="#2F5F4F" strokeWidth="5" fill="none" strokeLinecap="round" />)}
    </svg>
  );
}

/** Business loan: navy-glass towers, gold growth line */
export function TowersScene() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Defs id="tw" />
      <defs>
        <linearGradient id="tw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E6EEF6" /><stop offset="1" stopColor="#F7F4EC" /></linearGradient>
        <linearGradient id="tw-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1E3D6E" /><stop offset=".5" stopColor="#3A63A0" /><stop offset="1" stopColor="#0B1F3F" /></linearGradient>
        <linearGradient id="tw-glass2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#D3DEEC" /><stop offset=".55" stopColor="#F5F8FC" /><stop offset="1" stopColor="#B5C6DD" /></linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#tw-sky)" />
      <circle cx="300" cy="70" r="70" fill="#fff" opacity=".7" filter="url(#tw-soft)" />
      <polygon points="40,300 40,140 95,120 95,300" fill="url(#tw-glass2)" />
      <polygon points="110,300 110,70 150,40 190,70 190,300" fill="url(#tw-glass)" />
      {[...Array(18)].map((_, i) => <line key={i} x1="110" x2="190" y1={84 + i * 12} y2={84 + i * 12} stroke="#A9C3EA" strokeOpacity=".25" />)}
      <line x1="150" y1="40" x2="150" y2="300" stroke="#C6D7F2" strokeOpacity=".35" />
      <polygon points="205,300 205,110 265,95 265,300" fill="url(#tw-glass2)" />
      {[...Array(10)].map((_, i) => <line key={i} x1="205" x2="265" y1={120 + i * 18} y2={116 + i * 18} stroke="#0B1F3F" strokeOpacity=".12" />)}
      <polygon points="280,300 280,150 360,150 360,300" fill="url(#tw-glass)" opacity=".92" />
      <rect x="0" y="282" width="400" height="18" fill="#E8E0CF" />
      <path d="M30 250 L110 222 L170 232 L240 180 L300 190 L372 118" stroke="url(#tw-gold)" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {[[110, 222], [170, 232], [240, 180], [300, 190]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#fff" stroke="#C6A76D" strokeWidth="2" />)}
      <path d="M372 118 l-16 2 8 12z" fill="#C6A76D" />
      {/* figure: entrepreneur silhouette */}
      <g transform="translate(318 214)">
        <ellipse cx="10" cy="68" rx="18" ry="4" fill="#000" opacity=".18" />
        <circle cx="10" cy="6" r="7" fill="#111A2C" />
        <path d="M-2 16 q12 -6 24 0 l4 30 h-32z" fill="#111A2C" />
        <rect x="-1" y="44" width="7" height="24" rx="2" fill="#111A2C" /><rect x="14" y="44" width="7" height="24" rx="2" fill="#111A2C" />
        <rect x="22" y="28" width="12" height="9" rx="1.5" fill="#C6A76D" />
      </g>
    </svg>
  );
}

/** Lifestyle banner skyline, three depth layers so the parent can parallax them */
export function SkylineLayer({ layer }: { layer: 'far' | 'mid' | 'near' }) {
  if (layer === 'far') return (
    <svg viewBox="0 0 1600 500" className="h-full w-full" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><linearGradient id="sk-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2C4E80" /><stop offset="1" stopColor="#1C365F" /></linearGradient></defs>
      <path d="M0 380 h80 v-60 h40 v40 h60 v-110 h30 v-30 h20 v30 h30 v150 h70 v-90 h50 v-40 h40 v130 h90 v-170 l30 -30 30 30 v170 h80 v-70 h60 v-120 h20 v-40 h20 v40 h20 v190 h90 v-60 h70 v-140 h60 v140 h80 v-50 h60 v-100 h40 v150 h90 v-80 h60 v80 h80 V500 H0z" fill="url(#sk-f)" opacity=".55" />
    </svg>
  );
  if (layer === 'mid') return (
    <svg viewBox="0 0 1600 500" className="h-full w-full" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><linearGradient id="sk-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#173461" /><stop offset="1" stopColor="#0D2245" /></linearGradient></defs>
      <path d="M0 440 h120 v-120 h70 v-60 h50 v180 h110 v-220 l45 -40 45 40 v220 h120 v-90 h80 v-150 h30 v-50 h30 v50 h30 v240 h130 v-170 h90 v170 h100 v-120 h70 v-200 h20 v-30 h20 v30 h20 v320 h140 v-80 h90 V500 H0z" fill="url(#sk-m)" />
      {[...Array(60)].map((_, i) => <rect key={i} x={140 + (i * 97) % 1380} y={300 + (i * 53) % 130} width="6" height="9" fill="#E8D5A8" opacity={0.35 + ((i * 7) % 5) / 10} />)}
    </svg>
  );
  return (
    <svg viewBox="0 0 1600 500" className="h-full w-full" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><linearGradient id="sk-n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#06142A" stopOpacity=".2" /><stop offset="1" stopColor="#040C1C" /></linearGradient></defs>
      {/* sea-link style cable stays */}
      <g stroke="#C6A76D" strokeWidth="1.4" opacity=".7">
        {[...Array(12)].map((_, i) => <line key={i} x1="1180" y1="300" x2={1000 + i * 30} y2="440" />)}
        {[...Array(12)].map((_, i) => <line key={'b' + i} x1="1420" y1="320" x2={1270 + i * 27} y2="440" />)}
      </g>
      <rect x="1174" y="290" width="12" height="160" fill="#C6A76D" /><rect x="1414" y="310" width="12" height="140" fill="#C6A76D" />
      <rect x="0" y="440" width="1600" height="8" fill="#C6A76D" opacity=".8" />
      <rect x="0" y="448" width="1600" height="52" fill="url(#sk-n)" />
    </svg>
  );
}

/** Gateway of India line-art watermark for the footer */
export function GatewayLineArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 340" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M40 330 H560" />
      <path d="M70 330 V150 H530 V330" />
      <path d="M70 150 V120 H530 V150" />
      <path d="M60 120 H540" /><path d="M66 112 H534" />
      {/* central arch */}
      <path d="M240 330 V215 Q240 160 300 150 Q360 160 360 215 V330" />
      <path d="M252 330 V220 Q252 172 300 164 Q348 172 348 220 V330" />
      {/* side arches */}
      <path d="M110 330 V245 Q110 215 140 210 Q170 215 170 245 V330" />
      <path d="M430 330 V245 Q430 215 460 210 Q490 215 490 245 V330" />
      <path d="M190 260 Q190 240 205 236 Q220 240 220 260 V300 H190Z" />
      <path d="M380 260 Q380 240 395 236 Q410 240 410 260 V300 H380Z" />
      {/* turrets */}
      {[80, 200, 400, 520].map((x) => (
        <g key={x}>
          <path d={`M${x - 10} 112 V70 H${x + 10} V112`} />
          <path d={`M${x - 14} 70 H${x + 14}`} />
          <path d={`M${x - 10} 70 Q${x} 40 ${x + 10} 70`} />
          <path d={`M${x} 46 V36`} />
        </g>
      ))}
      {/* central dome band */}
      <path d="M250 112 V90 H350 V112" /><path d="M250 90 Q300 50 350 90" />
      {[...Array(14)].map((_, i) => <path key={i} d={`M${90 + i * 32} 120 V150`} opacity=".6" />)}
      {[...Array(24)].map((_, i) => <path key={'l' + i} d={`M${74 + i * 19} 126 h10`} opacity=".4" />)}
      <path d="M0 336 Q150 326 300 336 T600 336" opacity=".5" />
    </svg>
  );
}

/** Editorial still-life for article cards */
export function StillLife({ tone, variant }: { tone: 'ice' | 'sand' | 'sky' | 'blush'; variant: number }) {
  const bg = { ice: ['#EAF0F9', '#D3E0F1'], sand: ['#F3EEE2', '#E5DAC2'], sky: ['#E8EFF6', '#CFDDEA'], blush: ['#F6ECE6', '#EBD3C7'] }[tone];
  const id = `sl${variant}`;
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Defs id={id} />
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={bg[0]} /><stop offset="1" stopColor={bg[1]} /></linearGradient>
        <radialGradient id={`${id}-sphere`} cx=".35" cy=".3" r=".75"><stop offset="0" stopColor="#4C7BC4" /><stop offset=".5" stopColor="#1E3D6E" /><stop offset="1" stopColor="#06142A" /></radialGradient>
        <radialGradient id={`${id}-pearl`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#D8DDE6" /></radialGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${id}-bg)`} />
      <rect y="180" width="400" height="80" fill="#fff" opacity=".35" />
      <ellipse cx="200" cy="212" rx="120" ry="10" fill="#000" opacity=".1" filter={`url(#${id}-blur)`} />
      {variant % 3 === 0 && (<>
        <rect x="140" y="150" width="120" height="58" rx="4" fill="#FAF9F6" stroke="#C6A76D" />
        <circle cx="200" cy="112" r="40" fill={`url(#${id}-sphere)`} />
        <path d="M168 100 a34 34 0 0 1 22 -22" stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>)}
      {variant % 3 === 1 && (<>
        {[0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx="170" cy={204 - i * 9} rx="34" ry="8" fill={`url(#${id}-gold)`} stroke="#8C6F3C" strokeWidth=".6" />)}
        <rect x="222" y="120" width="56" height="88" rx="3" fill="#FAF9F6" stroke="#C6A76D" />
        <path d="M232 190 L246 170 L258 178 L270 140" stroke="#0B1F3F" strokeWidth="2.5" fill="none" />
      </>)}
      {variant % 3 === 2 && (<>
        <path d="M150 208 V140 a50 50 0 0 1 100 0 V208" fill="#FAF9F6" stroke="#C6A76D" strokeWidth="2" />
        <circle cx="200" cy="168" r="22" fill={`url(#${id}-pearl)`} />
        <rect x="138" y="204" width="124" height="8" rx="2" fill={`url(#${id}-gold)`} />
      </>)}
    </svg>
  );
}

/** Loan against securities: share chart, fund pie and policy shield under a gold lock */
export function PortfolioScene() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Defs id="pf" />
      <defs>
        <linearGradient id="pf-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EAF0F9" /><stop offset="1" stopColor="#F7F4EC" /></linearGradient>
        <linearGradient id="pf-panel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#EEF2F7" /></linearGradient>
        <linearGradient id="pf-navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#24497F" /><stop offset="1" stopColor="#06142A" /></linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#pf-bg)" />
      <circle cx="320" cy="60" r="70" fill="#fff" opacity=".7" filter="url(#pf-soft)" />
      <rect y="232" width="400" height="68" fill="#E8E0CF" opacity=".7" />
      <ellipse cx="200" cy="246" rx="170" ry="12" fill="#000" opacity=".1" filter="url(#pf-blur)" />
      {/* share chart panel */}
      <g transform="translate(36 70) rotate(-6)">
        <rect width="150" height="110" rx="14" fill="url(#pf-panel)" stroke="#C6A76D" strokeOpacity=".5" />
        {[0, 1, 2].map((i) => <line key={i} x1="14" x2="136" y1={30 + i * 26} y2={30 + i * 26} stroke="#0B1F3F" strokeOpacity=".08" />)}
        <path d="M16 88 L42 70 L62 78 L88 50 L110 58 L134 26" stroke="#2F64C4" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 88 L42 70 L62 78 L88 50 L110 58 L134 26 V100 H16Z" fill="#2F64C4" opacity=".1" />
      </g>
      {/* mutual fund pie */}
      <g transform="translate(250 108)">
        <circle r="52" fill="url(#pf-navy)" />
        <path d="M0 0 L0 -52 A52 52 0 0 1 49 17 Z" fill="url(#pf-gold)" />
        <path d="M0 0 L49 17 A52 52 0 0 1 -10 51 Z" fill="#A9C3EA" />
        <circle r="20" fill="#F5F8FC" />
      </g>
      {/* insurance shield */}
      <g transform="translate(150 150)">
        <path d="M0 0 L34 -12 L68 0 V30 C68 56 46 70 34 76 C22 70 0 56 0 30 Z" fill="url(#pf-navy)" stroke="url(#pf-gold)" strokeWidth="3" />
        <path d="M20 34 L30 44 L50 24" stroke="#E8D5A8" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* gold lock (pledge) */}
      <g transform="translate(300 176)">
        <path d="M10 22 V10 a16 16 0 0 1 32 0 V22" stroke="url(#pf-gold)" strokeWidth="7" fill="none" />
        <rect x="0" y="20" width="52" height="42" rx="8" fill="url(#pf-gold)" />
        <circle cx="26" cy="38" r="5" fill="#0B1F3F" /><rect x="24" y="40" width="4" height="12" rx="2" fill="#0B1F3F" />
      </g>
      {/* coins */}
      {[0, 1, 2, 3].map((i) => <ellipse key={i} cx="90" cy={226 - i * 8} rx="30" ry="7" fill="url(#pf-gold)" stroke="#8C6F3C" strokeWidth=".6" />)}
    </svg>
  );
}
