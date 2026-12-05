/**
 * Original flat illustrations for reHUB (no stock art, no real people).
 * Colours come from the theme tokens in globals.css, so they follow the brand.
 * Each scene is 480 x 346; size it with className (it scales, and can crop with `crop`).
 */

const C = {
  brand: "var(--color-brand)",
  brandDark: "var(--color-brand-hover)",
  soft: "var(--color-brand-soft)",
  mist: "var(--color-brand-mist)",
  ink: "var(--color-ink)",
  line: "var(--color-line)",
  leaf: "var(--color-illus-leaf)",
  sky: "var(--color-illus-sky)",
  sand: "var(--color-illus-sand)",
  steel: "var(--color-illus-steel)",
  skin1: "var(--color-illus-skin-1)",
  skin2: "var(--color-illus-skin-2)",
  skin3: "var(--color-illus-skin-3)",
  hair: "var(--color-illus-hair)",
  grey: "var(--color-illus-grey)",
};

type Props = { className?: string; crop?: boolean; title?: string };

function Frame({ className, crop, title, children }: Props & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 480 346"
      className={className}
      preserveAspectRatio={crop ? "xMidYMid slice" : "xMidYMid meet"}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {children}
    </svg>
  );
}

/** A physical therapist guides an older patient walking between parallel bars. */
export function PatientWalkIllustration(props: Props) {
  return (
    <Frame {...props}>
      <rect width="480" height="346" fill={C.mist} />
      <circle cx="400" cy="60" r="78" fill="white" opacity="0.35" />
      <circle cx="40" cy="320" r="110" fill={C.leaf} opacity="0.18" />

      {/* window */}
      <rect x="44" y="40" width="112" height="124" rx="10" fill="white" opacity="0.85" />
      <rect x="98" y="40" width="4" height="124" fill={C.steel} opacity="0.35" />
      <rect x="44" y="100" width="112" height="4" fill={C.steel} opacity="0.35" />
      <rect x="44" y="40" width="112" height="124" rx="10" fill="none" stroke={C.steel} strokeOpacity="0.35" strokeWidth="3" />

      {/* floor */}
      <rect y="282" width="480" height="64" fill={C.sky} />
      <rect y="282" width="480" height="4" fill="white" opacity="0.6" />

      {/* parallel bars (back rail) */}
      <rect x="96" y="186" width="292" height="7" rx="3.5" fill={C.steel} opacity="0.5" />

      {/* patient */}
      <path d="M196 238 L188 288" stroke={C.ink} strokeWidth="15" strokeLinecap="round" />
      <path d="M210 238 L224 286" stroke={C.ink} strokeWidth="15" strokeLinecap="round" />
      <ellipse cx="184" cy="292" rx="13" ry="6" fill={C.hair} />
      <ellipse cx="230" cy="290" rx="13" ry="6" fill={C.hair} />
      <rect x="180" y="166" width="48" height="80" rx="20" fill={C.leaf} />
      <path d="M186 186 L162 204" stroke={C.leaf} strokeWidth="12" strokeLinecap="round" />
      <path d="M222 186 L244 204" stroke={C.leaf} strokeWidth="12" strokeLinecap="round" />
      <circle cx="160" cy="205" r="7" fill={C.skin1} />
      <circle cx="246" cy="205" r="7" fill={C.skin1} />
      <rect x="196" y="152" width="16" height="18" rx="6" fill={C.skin1} />
      <circle cx="204" cy="142" r="20" fill={C.skin1} />
      <path d="M184 140 C184 118 224 116 224 138 C218 128 196 126 184 140 Z" fill={C.grey} />
      <circle cx="211" cy="143" r="1.8" fill={C.ink} />
      <path d="M206 151 Q210 154 214 151" stroke={C.ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />

      {/* therapist */}
      <path d="M280 240 L276 288" stroke={C.brandDark} strokeWidth="15" strokeLinecap="round" />
      <path d="M296 240 L300 288" stroke={C.brandDark} strokeWidth="15" strokeLinecap="round" />
      <ellipse cx="273" cy="292" rx="13" ry="6" fill="white" />
      <ellipse cx="304" cy="292" rx="13" ry="6" fill="white" />
      <rect x="264" y="158" width="50" height="90" rx="20" fill={C.brand} />
      <rect x="296" y="176" width="12" height="16" rx="3" fill="white" />
      <path d="M270 180 L238 198" stroke={C.brand} strokeWidth="12" strokeLinecap="round" />
      <circle cx="234" cy="200" r="7" fill={C.skin2} />
      <path d="M308 180 L326 204" stroke={C.brand} strokeWidth="12" strokeLinecap="round" />
      <circle cx="327" cy="206" r="7" fill={C.skin2} />
      <rect x="280" y="144" width="16" height="18" rx="6" fill={C.skin2} />
      <circle cx="288" cy="132" r="20" fill={C.skin2} />
      <path d="M268 132 C266 108 310 106 309 130 C302 120 282 118 268 132 Z" fill={C.hair} />
      <circle cx="281" cy="134" r="1.8" fill={C.ink} />
      <path d="M276 142 Q280 145 284 142" stroke={C.ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />

      {/* parallel bars (front rail + posts) */}
      <rect x="96" y="202" width="292" height="8" rx="4" fill={C.steel} />
      <rect x="100" y="206" width="8" height="80" rx="3" fill={C.steel} />
      <rect x="376" y="206" width="8" height="80" rx="3" fill={C.steel} />

      {/* plant */}
      <ellipse cx="428" cy="220" rx="10" ry="26" fill={C.leaf} transform="rotate(-24 428 220)" />
      <ellipse cx="446" cy="214" rx="10" ry="28" fill={C.leaf} opacity="0.85" transform="rotate(18 446 214)" />
      <ellipse cx="437" cy="206" rx="9" ry="30" fill={C.brand} opacity="0.7" />
      <rect x="418" y="240" width="38" height="44" rx="7" fill={C.brand} />

      {/* heart badge */}
      <circle cx="360" cy="110" r="26" fill="white" />
      <path d="M360 121 C346 112 348 99 356 99 C359 99 360 102 360 102 C360 102 361 99 364 99 C372 99 374 112 360 121 Z" fill={C.brand} />
    </Frame>
  );
}

/** A physiatrist at her desk sends a 7-field referral to PT, OT and SLP. */
export function ProviderReferralIllustration(props: Props) {
  const rows = [70, 52, 62, 44, 66, 38, 56];
  return (
    <Frame {...props}>
      <rect width="480" height="346" fill={C.mist} />
      <circle cx="70" cy="70" r="80" fill={C.sky} opacity="0.7" />
      <circle cx="440" cy="330" r="100" fill={C.leaf} opacity="0.18" />
      <rect y="282" width="480" height="64" fill={C.sky} />
      <rect y="282" width="480" height="4" fill="white" opacity="0.6" />

      {/* clinician */}
      <rect x="104" y="156" width="78" height="96" rx="26" fill="white" />
      <path d="M143 160 L130 210 M143 160 L156 210" stroke={C.line} strokeWidth="3" />
      <path d="M128 170 C120 200 132 222 143 222 C154 222 166 200 158 170" stroke={C.ink} strokeWidth="3" fill="none" />
      <circle cx="143" cy="224" r="5" fill={C.ink} />
      <rect x="135" y="140" width="16" height="20" rx="6" fill={C.skin3} />
      <circle cx="143" cy="126" r="21" fill={C.skin3} />
      <circle cx="143" cy="96" r="11" fill={C.hair} />
      <path d="M121 126 C120 100 166 98 165 124 C158 112 132 110 121 126 Z" fill={C.hair} />
      <circle cx="136" cy="128" r="1.8" fill={C.ink} />
      <circle cx="150" cy="128" r="1.8" fill={C.ink} />
      <path d="M138 137 Q143 141 148 137" stroke={C.ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />

      {/* laptop */}
      <rect x="160" y="196" width="78" height="48" rx="5" fill={C.ink} />
      <rect x="168" y="204" width="40" height="5" rx="2.5" fill={C.leaf} />
      <rect x="168" y="214" width="56" height="4" rx="2" fill="white" opacity="0.5" />
      <rect x="168" y="222" width="48" height="4" rx="2" fill="white" opacity="0.5" />
      <rect x="152" y="242" width="94" height="6" rx="3" fill={C.steel} />

      {/* desk */}
      <rect x="44" y="246" width="230" height="12" rx="4" fill={C.steel} />
      <rect x="58" y="256" width="9" height="30" fill={C.steel} />
      <rect x="252" y="256" width="9" height="30" fill={C.steel} />
      <rect x="62" y="222" width="22" height="24" rx="4" fill={C.sand} />

      {/* referral card */}
      <rect x="272" y="54" width="128" height="200" rx="12" fill="white" />
      <path d="M272 66 A12 12 0 0 1 284 54 L388 54 A12 12 0 0 1 400 66 L400 84 L272 84 Z" fill={C.brand} />
      <text x="286" y="74" fill="white" fontSize="11" fontWeight="700" letterSpacing="2" fontFamily="Inter Variable, sans-serif">
        REFERRAL
      </text>
      {rows.map((w, i) => (
        <g key={i}>
          <circle cx="292" cy={104 + i * 21} r="7" fill={C.soft} />
          <text x="292" y={107.5 + i * 21} textAnchor="middle" fill={C.brand} fontSize="9" fontWeight="700" fontFamily="Inter Variable, sans-serif">
            {i + 1}
          </text>
          <rect x="306" y={101 + i * 21} width={w} height="6" rx="3" fill={C.line} />
        </g>
      ))}
      <circle cx="394" cy="250" r="16" fill={C.leaf} />
      <path d="M386 250 L392 256 L403 244" stroke="white" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />

      {/* recipients */}
      {[
        { y: 92, label: "PT", fill: C.brand },
        { y: 164, label: "OT", fill: C.brandDark },
        { y: 236, label: "SLP", fill: C.leaf },
      ].map((n) => (
        <g key={n.label}>
          <path d={`M400 ${n.y + 40 > 254 ? 220 : n.y + 20} L430 ${n.y}`} stroke={C.brand} strokeOpacity="0.5" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" fill="none" />
          <circle cx="444" cy={n.y} r="22" fill={n.fill} />
          <text x="444" y={n.y + 4.5} textAnchor="middle" fill="white" fontSize="12" fontWeight="700" fontFamily="Inter Variable, sans-serif">
            {n.label}
          </text>
        </g>
      ))}
    </Frame>
  );
}

/** Small scene for empty states: a calendar with a check and a leaf. 160 x 120. */
export function EmptyCalendarIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden>
      <circle cx="80" cy="62" r="56" fill={C.soft} />
      <rect x="44" y="32" width="72" height="62" rx="10" fill="white" />
      <path d="M44 42 A10 10 0 0 1 54 32 L106 32 A10 10 0 0 1 116 42 L116 50 L44 50 Z" fill={C.brand} />
      <rect x="58" y="26" width="6" height="14" rx="3" fill={C.ink} />
      <rect x="96" y="26" width="6" height="14" rx="3" fill={C.ink} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect key={`${r}${c}`} x={54 + c * 14} y={58 + r * 11} width="9" height="6" rx="2" fill={r === 1 && c === 2 ? C.leaf : C.line} />
        )),
      )}
      <circle cx="116" cy="92" r="13" fill={C.leaf} />
      <path d="M110 92 L114.5 96.5 L122 88" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
