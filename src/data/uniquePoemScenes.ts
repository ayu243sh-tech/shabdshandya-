// Dedicated watercolor, gouache & ink-wash SVG paintings ensuring every curated poem has a rich, distinct visual stage.

interface WatercolorCanvasOptions {
  seed: number;
  skyTop: string;
  skyMid?: string;
  skyBottom: string;
  paperTint?: string;
  frameInk?: string;
}

const paintWatercolorCanvas = (
  key: string,
  opts: WatercolorCanvasOptions,
  extraDefs: string,
  artworkLayers: string
): string => {
  const paper = opts.paperTint ?? '#FBF5E8';
  const frameInk = opts.frameInk ?? '#36271C';
  const skyMid = opts.skyMid ?? opts.skyTop;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="${key}-sky" x1="0" y1="0" x2="0.15" y2="1">
      <stop offset="0%" stop-color="${opts.skyTop}"/>
      <stop offset="52%" stop-color="${skyMid}"/>
      <stop offset="100%" stop-color="${opts.skyBottom}"/>
    </linearGradient>
    <radialGradient id="${key}-vignette" cx="50%" cy="48%" r="68%">
      <stop offset="65%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#2B1D12" stop-opacity="0.22"/>
    </radialGradient>
    <filter id="${key}-wc" x="-12%" y="-12%" width="124%" height="124%">
      <feTurbulence type="fractalNoise" baseFrequency="0.017" numOctaves="4" seed="${opts.seed}" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="16" xChannelSelector="R" yChannelSelector="G" result="disp"/>
      <feGaussianBlur in="disp" stdDeviation="0.7"/>
    </filter>
    <filter id="${key}-brush" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="${opts.seed + 7}" result="bnoise"/>
      <feDisplacementMap in="SourceGraphic" in2="bnoise" scale="7" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="${key}-ink" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="${opts.seed + 19}" result="inoise"/>
      <feDisplacementMap in="SourceGraphic" in2="inoise" scale="2.3" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="${key}-glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="14"/>
    </filter>
    <filter id="${key}-paper" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="${opts.seed + 31}" result="grain"/>
      <feColorMatrix type="saturate" values="0.15" in="grain" result="softgrain"/>
    </filter>
    ${extraDefs}
  </defs>
  <rect width="800" height="500" fill="${paper}"/>
  <rect x="12" y="12" width="776" height="476" rx="4" fill="url(#${key}-sky)"/>
  ${artworkLayers}
  <rect x="12" y="12" width="776" height="476" fill="url(#${key}-vignette)" pointer-events="none"/>
  <rect x="12" y="12" width="776" height="476" filter="url(#${key}-paper)" opacity="0.08" pointer-events="none"/>
  <rect x="12" y="12" width="776" height="476" fill="none" stroke="${frameInk}" stroke-width="1.6" stroke-opacity="0.45" filter="url(#${key}-ink)"/>
</svg>`;
};

export const POEM_UNIQUE_SVG_SCENES: Record<string, string> = {
  // 1. Founder Archive — Radha & Flute Dusk Watercolor
  'maurya-main-aur-meri-radha': paintWatercolorCanvas(
    'radha',
    {
      seed: 101,
      skyTop: '#2E1E3B',
      skyMid: '#7B3952',
      skyBottom: '#E7A163',
    },
    `<radialGradient id="radha-moon-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF5D6" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#F6BA77" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#7B3952" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="radha-water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3E2546"/>
      <stop offset="100%" stop-color="#191124"/>
    </linearGradient>`,
    `
    <g filter="url(#radha-wc)">
      <ellipse cx="260" cy="145" rx="220" ry="65" fill="#A64B63" opacity="0.35"/>
      <ellipse cx="560" cy="185" rx="240" ry="70" fill="#EE9E5A" opacity="0.32"/>
    </g>
    <circle cx="585" cy="145" r="145" fill="url(#radha-moon-glow)" filter="url(#radha-glow)"/>
    <circle cx="585" cy="145" r="54" fill="#FDF0C9" opacity="0.92" filter="url(#radha-brush)"/>
    <path d="M12 340 Q210 300 410 338 T788 322 L788 488 L12 488 Z" fill="url(#radha-water)" filter="url(#radha-brush)"/>
    <g filter="url(#radha-wc)" opacity="0.55">
      <ellipse cx="585" cy="392" rx="115" ry="13" fill="#F2B872"/>
      <ellipse cx="585" cy="422" rx="75" ry="8" fill="#FBE1A8"/>
    </g>
    <g filter="url(#radha-wc)" opacity="0.88">
      <path d="M12 18 C110 20 190 95 215 170 C140 165 55 215 12 290 Z" fill="#1C282B"/>
      <path d="M85 45 C145 75 215 135 235 190" stroke="#18121B" stroke-width="9" fill="none"/>
    </g>
    <g filter="url(#radha-ink)">
      <path d="M210 318 L548 248" stroke="#E0B15E" stroke-width="11" stroke-linecap="round"/>
      <path d="M210 318 L548 248" stroke="#5E3E16" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="275" cy="304" r="3.8" fill="#2A182E"/><circle cx="312" cy="297" r="3.8" fill="#2A182E"/>
      <circle cx="349" cy="289" r="3.8" fill="#2A182E"/><circle cx="386" cy="281" r="3.8" fill="#2A182E"/>
      <ellipse cx="486" cy="210" rx="34" ry="54" transform="rotate(-24 486 210)" fill="#156674" opacity="0.92"/>
      <ellipse cx="489" cy="204" rx="19" ry="30" transform="rotate(-24 489 204)" fill="#E3AA3B"/>
      <circle cx="491" cy="199" r="8" fill="#192847"/>
      <path d="M446 266 Q470 232 486 212" stroke="#D9A34A" stroke-width="3" fill="none"/>
    </g>
    `
  ),

  // ============================================================================
  // All 10 Avadh Gaon Series poems now use dedicated realistic watercolor .jpg paintings in gaonSeriesPoems.ts.

  // All 10 School and Bachpan Series poems now use dedicated realistic watercolor .jpg paintings in schoolSeriesPoems.ts.

  // ============================================================================
  // SANGAM, HOSTEL and CITY SERIES — Painterly Brush-Stroke Scenes
  // ============================================================================

  'maurya-kiraye-ka-kamra-pehli-raat': paintWatercolorCanvas(
    'hostelroom',
    {
      seed: 402,
      skyTop: '#DFD2BD',
      skyBottom: '#CBB99E',
    },
    '',
    `
    <g filter="url(#hostelroom-wc)" opacity="0.35">
      <ellipse cx="220" cy="220" rx="180" ry="120" fill="#B59F82"/>
    </g>
    <g filter="url(#hostelroom-ink)">
      <!-- Iron-grilled hostel window open to crescent moon -->
      <rect x="420" y="74" width="230" height="212" fill="#203044" stroke="#5A4434" stroke-width="7"/>
      <circle cx="595" cy="122" r="17" fill="#FDE6A6"/>
      <line x1="535" y1="74" x2="535" y2="286" stroke="#5A4434" stroke-width="5"/>
      <line x1="420" y1="180" x2="650" y2="180" stroke="#5A4434" stroke-width="5"/>
      <!-- Wall map of India / UP and steel trunk -->
      <rect x="132" y="102" width="166" height="196" fill="#F7F0E2" stroke="#8C7B66" stroke-width="2"/>
      <path d="M196 138 L242 164 L232 224 L186 260 L166 214 Z" fill="#C47754" opacity="0.82"/>
      <rect x="112" y="342" width="222" height="96" rx="6" fill="#415666" stroke="#212D36" stroke-width="2.6"/>
      <rect x="195" y="342" width="56" height="16" fill="#8C99A3"/>
    </g>
    `
  ),

  'maurya-katra-civil-lines-kulhad-chai': paintWatercolorCanvas(
    'katrachai',
    {
      seed: 403,
      skyTop: '#2B2840',
      skyMid: '#5E383C',
      skyBottom: '#A65239',
    },
    '',
    `
    <circle cx="425" cy="245" r="145" fill="#F5A65B" opacity="0.22" filter="url(#katrachai-glow)"/>
    <path d="M12 340 Q400 330 788 340 L788 488 L12 488 Z" fill="#3B2920" filter="url(#katrachai-brush)"/>
    <g filter="url(#katrachai-ink)">
      <!-- Twin steaming clay kulhads on weathered wooden bench -->
      <polygon points="308,214 416,214 394,338 330,338" fill="#B85C35" stroke="#4D210F" stroke-width="2.5"/>
      <ellipse cx="362" cy="214" rx="54" ry="11" fill="#7D3B1E" stroke="#4D210F" stroke-width="2"/>
      <polygon points="444,234 538,234 520,338 462,338" fill="#B85C35" stroke="#4D210F" stroke-width="2.5"/>
      <ellipse cx="491" cy="234" rx="47" ry="10" fill="#7D3B1E" stroke="#4D210F" stroke-width="2"/>
    </g>
    <g filter="url(#katrachai-wc)" stroke="#FBF6EE" stroke-width="4" fill="none" opacity="0.65" stroke-linecap="round">
      <path d="M348 188 Q334 148 358 106"/><path d="M382 186 Q396 146 376 104"/>
      <path d="M486 210 Q474 172 496 136"/>
    </g>
    `
  ),

  'maurya-raat-do-baje-maggi-heater': paintWatercolorCanvas(
    'maggi',
    {
      seed: 404,
      skyTop: '#16161F',
      skyBottom: '#262430',
    },
    '',
    `
    <circle cx="400" cy="306" r="165" fill="#F25F22" opacity="0.28" filter="url(#maggi-glow)"/>
    <g filter="url(#maggi-ink)">
      <!-- Glowing red electric coil heater -->
      <rect x="274" y="294" width="252" height="78" rx="12" fill="#383B4A" stroke="#62667D" stroke-width="2.5"/>
      <path d="M308 316 C338 296 368 332 400 310 C432 296 462 332 492 310" stroke="#FF7B2E" stroke-width="8" fill="none" stroke-linecap="round"/>
      <!-- Steel saucepan -->
      <rect x="322" y="182" width="156" height="108" rx="8" fill="#C4CCD6" stroke="#6E7782" stroke-width="2.5"/>
      <line x1="478" y1="205" x2="575" y2="195" stroke="#2D323B" stroke-width="10" stroke-linecap="round"/>
    </g>
    <g filter="url(#maggi-wc)" stroke="#E5ECF2" stroke-width="3.5" fill="none" opacity="0.58" stroke-linecap="round">
      <path d="M360 156 Q346 116 370 86"/><path d="M416 154 Q432 116 408 82"/>
    </g>
    `
  ),

  'maurya-amma-ka-tiffin-ghar-ki-chitthi': paintWatercolorCanvas(
    'tiffin',
    {
      seed: 405,
      skyTop: '#EFE3CF',
      skyBottom: '#DCC8A9',
    },
    '',
    `
    <path d="M12 340 L788 340 L788 488 L12 488 Z" fill="#B5916B" filter="url(#tiffin-brush)"/>
    <g filter="url(#tiffin-ink)">
      <!-- 3-tier steel tiffin carrier -->
      <path d="M220 154 L220 348 M384 154 L384 348 M220 154 L384 154" stroke="#6E7882" stroke-width="4" fill="none"/>
      <rect x="234" y="168" width="136" height="58" rx="6" fill="#CBD2D9" stroke="#6E7882" stroke-width="2.2"/>
      <rect x="234" y="226" width="136" height="58" rx="6" fill="#D7DEE6" stroke="#6E7882" stroke-width="2.2"/>
      <rect x="234" y="284" width="136" height="58" rx="6" fill="#CBD2D9" stroke="#6E7882" stroke-width="2.2"/>
      <!-- Glass pickle jar -->
      <rect x="432" y="208" width="96" height="134" rx="12" fill="#D9883F" stroke="#7A4212" stroke-width="2.4"/>
      <rect x="440" y="190" width="80" height="22" rx="4" fill="#9A3412" stroke="#4D1908" stroke-width="1.8"/>
      <!-- Handwritten letter and envelope -->
      <rect x="554" y="264" width="128" height="82" rx="4" fill="#FBF6EC" stroke="#8C7B66" stroke-width="2"/>
      <path d="M554 264 L618 308 L682 264" fill="none" stroke="#9A3412" stroke-width="1.6"/>
    </g>
    `
  ),

  'maurya-cycle-se-sangam-ganga-hawa': paintWatercolorCanvas(
    'sangamcycle',
    {
      seed: 406,
      skyTop: '#A4CEE6',
      skyMid: '#DBECF2',
      skyBottom: '#FCEAD0',
    },
    '',
    `
    <circle cx="590" cy="134" r="85" fill="#FFF7D4" opacity="0.65" filter="url(#sangamcycle-glow)"/>
    <circle cx="590" cy="134" r="44" fill="#FFEFA6" opacity="0.92"/>
    <!-- Two merging river currents (Ganga + Yamuna watercolor blend) -->
    <path d="M12 284 Q380 248 788 278 L788 488 L12 488 Z" fill="#2A7A87" filter="url(#sangamcycle-brush)"/>
    <path d="M12 320 Q410 346 788 316 L788 488 L12 488 Z" fill="#469C88" opacity="0.82" filter="url(#sangamcycle-wc)"/>
    <!-- Sandy Sangam shore -->
    <path d="M12 400 Q400 374 788 416 L788 488 L12 488 Z" fill="#E3CEAE" filter="url(#sangamcycle-brush)"/>
    <g filter="url(#sangamcycle-ink)" stroke="#1C1917" stroke-width="3.8" fill="none">
      <circle cx="220" cy="404" r="24"/><circle cx="296" cy="404" r="24"/>
      <path d="M220 404 L256 374 L296 404" stroke="#9A3412"/>
    </g>
    `
  ),

  // ============================================================================
  // SACRED GHATS SERIES — Painterly Brush-Stroke Scenes
  // ============================================================================

  'maurya-lahron-par-bahte-patte-ke-diye': paintWatercolorCanvas(
    'patte',
    {
      seed: 502,
      skyTop: '#141D30',
      skyMid: '#1C2E47',
      skyBottom: '#294257',
    },
    '',
    `
    <!-- Moonlight shimmer and floating leaf-boat diyas -->
    <g filter="url(#patte-wc)" opacity="0.38">
      <ellipse cx="420" cy="150" rx="220" ry="30" fill="#3B5C78"/>
      <ellipse cx="340" cy="390" rx="240" ry="26" fill="#49708C"/>
    </g>
    <g filter="url(#patte-glow)">
      <circle cx="240" cy="306" r="46" fill="#FBBF24" opacity="0.38"/>
      <circle cx="430" cy="252" r="52" fill="#FBBF24" opacity="0.36"/>
      <circle cx="600" cy="342" r="42" fill="#FBBF24" opacity="0.34"/>
    </g>
    <g filter="url(#patte-ink)">
      <ellipse cx="240" cy="322" rx="28" ry="10" fill="#4D7C0F" stroke="#223B06" stroke-width="1.5"/>
      <path d="M240 286 C247 298 248 308 240 316 C232 308 233 298 240 286 Z" fill="#FDE047"/>
      <ellipse cx="430" cy="268" rx="30" ry="11" fill="#4D7C0F" stroke="#223B06" stroke-width="1.5"/>
      <path d="M430 230 C437 242 438 252 430 260 C422 252 423 242 430 230 Z" fill="#FDE047"/>
      <ellipse cx="600" cy="355" rx="24" ry="9" fill="#4D7C0F" stroke="#223B06" stroke-width="1.5"/>
      <path d="M600 321 C606 331 607 341 600 348 C593 341 594 331 600 321 Z" fill="#FDE047"/>
    </g>
    `
  ),

  'maurya-mandir-ki-purani-seedhiyan': paintWatercolorCanvas(
    'seedhiyan',
    {
      seed: 503,
      skyTop: '#E8B88A',
      skyMid: '#C98562',
      skyBottom: '#9E5E47',
    },
    '',
    `
    <g filter="url(#seedhiyan-wc)" opacity="0.45">
      <ellipse cx="240" cy="120" rx="180" ry="44" fill="#FCE0B6"/>
    </g>
    <g filter="url(#seedhiyan-ink)">
      <!-- Ancient temple spire and weathered sandstone ghat steps -->
      <polygon points="496,248 560,108 624,248" fill="#6E4231" stroke="#361E14" stroke-width="2.4"/>
      <circle cx="560" cy="100" r="7" fill="#E3A93B"/>
      <rect x="12" y="248" width="776" height="44" fill="#B59B82" stroke="#6E5A47" stroke-width="1.8"/>
      <rect x="12" y="292" width="776" height="44" fill="#9E856E" stroke="#63503F" stroke-width="1.8"/>
      <rect x="12" y="336" width="776" height="44" fill="#826D5B" stroke="#524234" stroke-width="1.8"/>
      <rect x="12" y="380" width="776" height="108" fill="#375C68"/>
    </g>
    `
  ),

  'maurya-peepal-tale-ghanti-bhajan-sandhya': paintWatercolorCanvas(
    'peepal',
    {
      seed: 506,
      skyTop: '#EA9652',
      skyMid: '#F5BD78',
      skyBottom: '#FCE5B8',
    },
    '',
    `
    <g filter="url(#peepal-ink)">
      <path d="M175 488 L194 206 L246 206 L264 488 Z" fill="#4A3427" stroke="#261912" stroke-width="2.4"/>
    </g>
    <g filter="url(#peepal-wc)">
      <ellipse cx="285" cy="152" rx="220" ry="118" fill="#4B7841" opacity="0.9"/>
      <ellipse cx="420" cy="172" rx="135" ry="74" fill="#5D8C4E" opacity="0.82"/>
    </g>
    <g filter="url(#peepal-ink)">
      <path d="M405 178 L384 260 L436 260 L415 178 Z" fill="#D99B26" stroke="#6E470A" stroke-width="2"/>
      <circle cx="410" cy="265" r="6" fill="#6E470A"/>
      <path d="M516 188 L500 252 L538 252 L522 188 Z" fill="#D99B26" stroke="#6E470A" stroke-width="2"/>
      <circle cx="519" cy="256" r="5" fill="#6E470A"/>
    </g>
    `
  ),

  'maurya-jal-ko-arpan-man-ka-shor-visarjan': paintWatercolorCanvas(
    'arpan',
    {
      seed: 507,
      skyTop: '#EE9B49',
      skyMid: '#F7CF88',
      skyBottom: '#4A7A8C',
    },
    '',
    `
    <circle cx="400" cy="208" r="125" fill="#FFF7D6" opacity="0.55" filter="url(#arpan-glow)"/>
    <circle cx="400" cy="208" r="72" fill="#FFF7D6" opacity="0.92" filter="url(#arpan-brush)"/>
    <rect x="12" y="294" width="776" height="194" fill="#356375" filter="url(#arpan-brush)"/>
    <g filter="url(#arpan-ink)">
      <path d="M308 345 C360 392 440 392 492 345" stroke="#FFE9AE" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M365 362 Q365 415 365 448 M400 370 Q400 426 400 468 M435 362 Q435 415 435 448" stroke="#D9F0F7" stroke-width="3" fill="none" stroke-dasharray="5 6"/>
    </g>
    `
  ),

  'maurya-ghat-ki-aakhiri-lau-param-shanti': paintWatercolorCanvas(
    'ghatlast',
    {
      seed: 508,
      skyTop: '#0F1624',
      skyMid: '#1C273A',
      skyBottom: '#0E1526',
    },
    '',
    `
    <circle cx="585" cy="115" r="76" fill="#F8FAFC" opacity="0.32" filter="url(#ghatlast-glow)"/>
    <circle cx="585" cy="115" r="32" fill="#F8FAFC" opacity="0.92"/>
    <rect x="12" y="300" width="776" height="188" fill="#162338"/>
    <ellipse cx="585" cy="360" rx="58" ry="10" fill="#E2E8F0" opacity="0.38" filter="url(#ghatlast-wc)"/>
    <circle cx="220" cy="264" r="64" fill="#F59E0B" opacity="0.32" filter="url(#ghatlast-glow)"/>
    <g filter="url(#ghatlast-ink)">
      <path d="M220 242 C227 253 228 264 220 271 C212 264 213 253 220 242 Z" fill="#FDE047"/>
      <path d="M194 274 C205 288 235 288 246 274 Z" fill="#9A3412" stroke="#4D1A09" stroke-width="1.6"/>
    </g>
    `
  ),
};
