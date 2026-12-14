/**
 * Original people illustrations for each product (flat, warm, realistic proportions).
 * To use real photography instead, add a data/URL entry in src/data/photos.ts —
 * <ProductImage> shows the photo when one is present and falls back to these.
 */
import type { ReactNode } from 'react';
import { photos, cutouts, type PhotoKey } from '../data/photos';

type P = {
  x: number; y?: number; s?: number; skin: string; hair: string; long?: boolean; outfit: string; inner: string;
  glasses?: boolean; moustache?: boolean; earrings?: boolean; bindi?: boolean; children?: ReactNode;
};

/** Upper body, front-facing. Origin = centre of head top area. */
function Person({ x, y = 0, s = 1, skin, hair, long, outfit, inner, glasses, moustache, earrings, bindi, children }: P) {
  const shade = 'rgba(0,0,0,.12)';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {long && <path d="M-33 104 Q-38 62 0 60 Q38 62 33 104 L40 176 Q24 168 22 136 L-22 136 Q-24 168 -40 176 Z" fill={hair} />}
      {/* torso */}
      <path d="M-62 320 L-60 196 Q-58 160 -22 152 L22 152 Q58 160 60 196 L62 320 Z" fill={outfit} />
      <path d="M-62 320 L-60 196 Q-58 170 -40 160 L-30 320 Z" fill={shade} />
      <rect x="-10" y="128" width="20" height="28" rx="6" fill={skin} />
      <rect x="-10" y="138" width="20" height="10" fill={shade} />
      <path d="M-18 152 L0 186 L18 152 Z" fill={inner} />
      <path d="M-18 152 L-6 176 L-26 158 Z" fill={outfit} opacity=".9" />
      <path d="M18 152 L6 176 L26 158 Z" fill={outfit} opacity=".9" />
      {/* head */}
      <ellipse cx="-27" cy="108" rx="5" ry="8" fill={skin} />
      <ellipse cx="27" cy="108" rx="5" ry="8" fill={skin} />
      <ellipse cx="0" cy="104" rx="27" ry="32" fill={skin} />
      <path d="M-27 104 Q-27 132 0 136 Q-18 128 -22 104 Z" fill={shade} opacity=".5" />
      {/* hair top */}
      {long
        ? <path d="M-29 104 Q-32 66 0 66 Q32 66 29 104 Q26 84 6 80 Q-8 92 -29 104 Z" fill={hair} />
        : <path d="M-28 100 Q-31 68 0 68 Q31 68 28 100 Q26 82 10 80 Q-10 78 -28 100 Z" fill={hair} />}
      {/* face */}
      <path d="M-15 95 q5 -3 10 0" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M5 95 q5 -3 10 0" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <ellipse cx="-10" cy="104" rx="2.6" ry="3.3" fill="#1C1714" />
      <ellipse cx="10" cy="104" rx="2.6" ry="3.3" fill="#1C1714" />
      <path d="M0 106 q-3 9 2 10" stroke="rgba(0,0,0,.25)" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="-15" cy="116" r="5" fill="#E07A6A" opacity=".18" />
      <circle cx="15" cy="116" r="5" fill="#E07A6A" opacity=".18" />
      {moustache && <path d="M-10 119 Q0 114 10 119 Q0 122 -10 119 Z" fill={hair} />}
      <path d="M-9 123 Q0 131 9 123" stroke="#7A3B2E" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {bindi && <circle cx="0" cy="88" r="2.2" fill="#B4233A" />}
      {earrings && <><circle cx="-28" cy="120" r="3" fill="#C6A76D" /><circle cx="28" cy="120" r="3" fill="#C6A76D" /></>}
      {glasses && <g stroke="#1C1714" strokeWidth="2" fill="rgba(255,255,255,.15)"><rect x="-21" y="97" width="16" height="13" rx="5" /><rect x="5" y="97" width="16" height="13" rx="5" /><path d="M-5 102 h10" /></g>}
      {children}
    </g>
  );
}

const Sky = ({ id, a, b }: { id: string; a: string; b: string }) => (
  <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
);

/** Personal loan — salaried professional at her desk */
export function SalariedScene() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Sky id="ps-bg" a="#EAF0F9" b="#F7F4EC" />
      <rect width="400" height="300" fill="url(#ps-bg)" />
      {/* window with city */}
      <rect x="250" y="26" width="128" height="140" rx="8" fill="#DCE8F6" stroke="#C6A76D" strokeWidth="3" />
      {[[262, 96, 16, 70], [282, 70, 20, 96], [306, 110, 18, 56], [328, 84, 22, 82], [354, 116, 16, 50]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} fill="#A9C3EA" />)}
      <line x1="314" y1="26" x2="314" y2="166" stroke="#C6A76D" strokeWidth="3" />
      {/* plant */}
      <rect x="28" y="168" width="34" height="40" rx="5" fill="#F3EEE2" stroke="#C6A76D" />
      {[...Array(7)].map((_, i) => <path key={i} d={`M45 168 q${-26 + i * 9} -48 ${-16 + i * 5} -82`} stroke="#3F7A62" strokeWidth="6" fill="none" strokeLinecap="round" />)}
      <Person x={185} y={8} skin="#B9784F" hair="#1E1714" long outfit="#0B1F3F" inner="#FFFFFF" earrings bindi>
        {/* lanyard + ID */}
        <path d="M-14 156 L-4 210 M14 156 L4 210" stroke="#2F64C4" strokeWidth="3" />
        <rect x="-10" y="206" width="20" height="26" rx="3" fill="#fff" stroke="#C6A76D" />
        <rect x="-6" y="211" width="12" height="7" rx="1.5" fill="#A9C3EA" />
      </Person>
      {/* desk */}
      <rect x="0" y="236" width="400" height="64" fill="#D9C4A0" />
      <rect x="0" y="236" width="400" height="8" fill="#C9AF84" />
      {/* arms resting */}
      <path d="M112 240 Q128 214 150 212 L176 224 L160 246 Z" fill="#0B1F3F" />
      <path d="M258 240 Q242 214 220 212 L194 224 L210 246 Z" fill="#0B1F3F" />
      <ellipse cx="176" cy="236" rx="13" ry="8" fill="#B9784F" />
      <ellipse cx="196" cy="236" rx="13" ry="8" fill="#B9784F" />
      {/* laptop (back side) */}
      <path d="M140 238 L150 176 L240 176 L250 238 Z" fill="#C7CED9" />
      <path d="M150 176 L240 176 L248 228 L142 228 Z" fill="#DDE2EA" />
      <circle cx="195" cy="204" r="7" fill="#fff" opacity=".8" />
      <rect x="128" y="236" width="134" height="6" rx="3" fill="#AEB6C2" />
      {/* mug */}
      <rect x="292" y="206" width="26" height="32" rx="5" fill="#fff" stroke="#0B1F3F" strokeWidth="2" />
      <path d="M318 214 q12 0 10 12 q-2 8 -10 6" stroke="#0B1F3F" strokeWidth="2" fill="none" />
      <path d="M300 198 q4 -8 0 -14 M310 198 q4 -8 0 -14" stroke="#C6A76D" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* salary badge */}
      <g transform="translate(300 54)">
        <rect x="-62" y="-20" width="124" height="40" rx="12" fill="#fff" stroke="#C9D3F5" />
        <circle cx="-40" cy="0" r="11" fill="#2F7D6B" /><path d="M-45 0 l4 4 l7 -8" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <rect x="-22" y="-8" width="64" height="6" rx="3" fill="#0B1F3F" /><rect x="-22" y="3" width="44" height="5" rx="2.5" fill="#A9C3EA" />
      </g>
    </svg>
  );
}

/** Business loan — shop owner with a tablet */
export function ShopOwnerScene() {
  const boxes = ['#C6A76D', '#2F64C4', '#E07A6A', '#2F7D6B', '#A9C3EA', '#F3E3BC'];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Sky id="bs-bg" a="#F7F1E6" b="#EDE4D3" />
      <rect width="400" height="300" fill="url(#bs-bg)" />
      {/* shelves */}
      {[46, 102, 158].map((y, r) => (
        <g key={y}>
          <rect x="16" y={y + 40} width="368" height="6" fill="#A88A50" />
          {[...Array(11)].map((_, i) => {
            if (i > 3 && i < 7) return null;
            const w = 22 + ((i * 7 + r * 3) % 12), h = 26 + ((i * 5 + r) % 14);
            return <rect key={i} x={22 + i * 33} y={y + 40 - h} width={w} height={h} rx="3" fill={boxes[(i + r) % boxes.length]} opacity=".9" />;
          })}
        </g>
      ))}
      <Person x={200} y={14} skin="#A86A43" hair="#1C1714" outfit="#2F64C4" inner="#E8EFF8" moustache>
        <path d="M-8 160 L-8 320 M8 160 L8 320" stroke="#1E3D6E" strokeWidth="1.5" opacity=".5" />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx="0" cy={196 + i * 18} r="1.8" fill="#fff" />)}
      </Person>
      {/* arm holding tablet */}
      <path d="M248 232 Q262 196 246 178 L232 184 Q242 204 232 232 Z" fill="#2F64C4" />
      <g transform="translate(236 196) rotate(-8)">
        <rect x="-38" y="-30" width="76" height="54" rx="6" fill="#0B1F3F" />
        <rect x="-33" y="-25" width="66" height="44" rx="3" fill="#EAF0F9" />
        <path d="M-26 10 L-12 0 L0 4 L16 -12 L26 -16" stroke="#2F7D6B" strokeWidth="3" fill="none" strokeLinecap="round" />
        {[-24, -12, 0, 12].map((x, i) => <rect key={x} x={x} y={14 - i * 4} width="7" height={4 + i * 4} rx="1" fill="#A9C3EA" />)}
      </g>
      <ellipse cx="228" cy="226" rx="10" ry="8" fill="#A86A43" />
      {/* counter */}
      <rect x="0" y="246" width="400" height="54" fill="#0B1F3F" />
      <rect x="0" y="246" width="400" height="7" fill="#C6A76D" />
      {/* QR stand */}
      <g transform="translate(82 208)">
        <rect x="-20" y="0" width="40" height="40" rx="4" fill="#fff" stroke="#C6A76D" strokeWidth="2" />
        {[...Array(16)].map((_, i) => (i * 7) % 3 ? <rect key={i} x={-14 + (i % 4) * 7} y={6 + Math.floor(i / 4) * 7} width="5" height="5" fill="#0B1F3F" /> : null)}
      </g>
      {/* open sign */}
      <g transform="translate(330 214)"><rect x="-30" y="-14" width="60" height="28" rx="6" fill="#2F7D6B" /><text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" fontFamily="Manrope">OPEN</text></g>
    </svg>
  );
}

/** Loan against shares / mutual funds — trader with market screens */
export function TraderScene() {
  const candles = [[20, 70, 92, 1], [36, 64, 84, 0], [52, 54, 78, 1], [68, 58, 70, 1], [84, 42, 62, 0], [100, 36, 56, 1], [116, 30, 48, 1], [132, 22, 40, 0], [148, 16, 34, 1]];
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Sky id="tr-bg" a="#0E1E3A" b="#1E3D6E" />
      <rect width="400" height="300" fill="url(#tr-bg)" />
      {/* wall screens */}
      <g transform="translate(18 26)">
        <rect width="170" height="110" rx="8" fill="#06142A" stroke="#4C7BC4" strokeOpacity=".6" />
        {candles.map(([x, top, bot, up]) => (
          <g key={x}><line x1={x} x2={x} y1={top - 6} y2={bot + 6} stroke={up ? '#3FBF8C' : '#E06A6A'} strokeWidth="1.5" /><rect x={x - 4} y={top} width="8" height={bot - top} fill={up ? '#3FBF8C' : '#E06A6A'} /></g>
        ))}
      </g>
      <g transform="translate(212 26)">
        <rect width="170" height="110" rx="8" fill="#06142A" stroke="#4C7BC4" strokeOpacity=".6" />
        <g transform="translate(52 56)">
          <circle r="34" fill="#24497F" />
          <path d="M0 0 L0 -34 A34 34 0 0 1 32 11 Z" fill="#C6A76D" />
          <path d="M0 0 L32 11 A34 34 0 0 1 -8 33 Z" fill="#A9C3EA" />
          <circle r="13" fill="#06142A" />
        </g>
        {[0, 1, 2].map((i) => <g key={i}><rect x="102" y={30 + i * 20} width="8" height="8" rx="2" fill={['#C6A76D', '#A9C3EA', '#24497F'][i]} /><rect x="116" y={31 + i * 20} width={36 - i * 6} height="6" rx="3" fill="#A9C3EA" opacity=".6" /></g>)}
      </g>
      <Person x={200} y={40} s={0.95} skin="#C08356" hair="#191412" outfit="#F5F5F2" inner="#0B1F3F" glasses>
        <path d="M-18 152 L0 186 L18 152" fill="none" stroke="#0B1F3F" strokeWidth="0" />
      </Person>
      {/* desk */}
      <rect x="0" y="252" width="400" height="48" fill="#C9AF84" />
      <rect x="0" y="252" width="400" height="6" fill="#B39466" />
      {/* hand holding phone */}
      <path d="M262 258 Q276 224 258 206 L244 212 Q256 232 246 258 Z" fill="#F5F5F2" />
      <g transform="translate(246 210) rotate(10)">
        <rect x="-13" y="-26" width="26" height="46" rx="5" fill="#0B1F3F" />
        <rect x="-10" y="-21" width="20" height="34" rx="2" fill="#EAF0F9" />
        <path d="M-7 6 L-2 0 L2 3 L7 -8" stroke="#2F7D6B" strokeWidth="2" fill="none" />
      </g>
      <ellipse cx="246" cy="232" rx="9" ry="8" fill="#C08356" />
      {/* laptop front */}
      <path d="M118 256 L128 214 L196 214 L204 256 Z" fill="#C7CED9" />
      <circle cx="164" cy="234" r="5" fill="#fff" opacity=".8" />
      {/* lock badge (pledge) */}
      <g transform="translate(350 220)">
        <circle r="24" fill="#C6A76D" />
        <path d="M-7 -2 V-8 a7 7 0 0 1 14 0 V-2" stroke="#0B1F3F" strokeWidth="3" fill="none" />
        <rect x="-10" y="-3" width="20" height="16" rx="3" fill="#0B1F3F" />
      </g>
    </svg>
  );
}

/** Credit cards — shopper paying by card */
export function ShopperScene() {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Sky id="sh-bg" a="#FBEFF4" b="#F3EEE2" />
      <rect width="400" height="300" fill="url(#sh-bg)" />
      {/* store arches */}
      {[40, 150, 260].map((x) => <path key={x} d={`M${x} 210 V96 a50 50 0 0 1 100 0 V210`} fill="#fff" opacity=".7" stroke="#E5D3C0" />)}
      {[[66, 140, '#E07A6A'], [96, 120, '#C6A76D'], [292, 132, '#2F64C4'], [320, 150, '#2F7D6B']].map(([x, y, c], i) => <path key={i} d={`M${x} ${y} l12 -30 l12 30 z`} fill={c as string} opacity=".8" />)}
      <Person x={190} y={10} skin="#B9784F" hair="#2A1C16" long outfit="#E07A6A" inner="#F6ECE6" earrings />
      {/* shopping bags */}
      <g transform="translate(96 206)">
        <path d="M-8 0 q8 -22 16 0" stroke="#0B1F3F" strokeWidth="3" fill="none" />
        <rect x="-22" y="0" width="44" height="54" rx="4" fill="#0B1F3F" />
        <rect x="-22" y="0" width="44" height="10" fill="#C6A76D" />
      </g>
      <g transform="translate(130 216)">
        <path d="M-6 0 q6 -18 12 0" stroke="#A88A50" strokeWidth="3" fill="none" />
        <rect x="-18" y="0" width="36" height="46" rx="4" fill="#F3E3BC" />
      </g>
      {/* arm with card */}
      <path d="M238 250 Q256 210 268 176 L254 170 Q240 204 222 238 Z" fill="#E07A6A" />
      <ellipse cx="264" cy="168" rx="9" ry="9" fill="#B9784F" />
      <g transform="translate(286 150) rotate(-16)">
        <rect x="-30" y="-19" width="60" height="38" rx="5" fill="#0B1F3F" />
        <rect x="-22" y="-8" width="12" height="9" rx="2" fill="#C6A76D" />
        <text x="22" y="13" textAnchor="end" fontSize="7" fontWeight="700" fill="#E8D5A8" fontFamily="Manrope">DIGIKARZ</text>
      </g>
      {/* card machine */}
      <g transform="translate(336 226)">
        <rect x="-20" y="-30" width="40" height="62" rx="7" fill="#24497F" />
        <rect x="-14" y="-24" width="28" height="16" rx="2" fill="#A9C3EA" />
        <path d="M-7 -16 l4 4 l9 -9" stroke="#2F7D6B" strokeWidth="2.5" fill="none" />
        {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={-13 + c * 10} y={-2 + r * 9} width="6" height="5" rx="1" fill="#E8EFF8" />))}
      </g>
      <rect x="0" y="258" width="400" height="42" fill="#E5D3C0" />
    </svg>
  );
}

const scenes: Record<PhotoKey, () => JSX.Element> = {
  personal: SalariedScene, business: ShopOwnerScene, securities: TraderScene, cards: ShopperScene,
};

/** Shows a real photo if one has been added in data/photos.ts, otherwise the illustration. */
export function ProductImage({ k, alt }: { k: PhotoKey; alt: string }) {
  const src = photos[k];
  if (src && cutouts[k]) return (
    <div className="relative h-full w-full overflow-hidden bg-[linear-gradient(160deg,#EAF0F9_0%,#D3E0F1_55%,#A9C3EA_100%)]">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1="0" x2="400" y1={60 + i * 50} y2={60 + i * 50} stroke="#0B1F3F" strokeOpacity=".06" />)}
        {[[40, 210, 40], [70, 190, 55], [100, 200, 45], [130, 165, 70], [160, 175, 60], [300, 120, 110], [330, 100, 125], [360, 80, 150]].map(([x, y, h], i) => <rect key={i} x={x} y={y} width="16" height={h} rx="3" fill="#2F64C4" opacity=".14" />)}
        <path d="M20 240 L90 205 L150 215 L230 150 L300 160 L380 70" stroke="#C6A76D" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".8" />
        <path d="M380 70 l-18 2 10 14z" fill="#C6A76D" opacity=".8" />
      </svg>
      <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute bottom-0 left-1/2 h-[96%] w-auto max-w-none -translate-x-1/2 object-contain" />
    </div>
  );
  if (src) return <img src={src} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />;
  const S = scenes[k];
  return <S />;
}
