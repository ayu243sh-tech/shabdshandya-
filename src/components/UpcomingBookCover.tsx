import React from 'react';
import upcomingBookCoverUrl from '../assets/images/dhai_akshar_cover_white_diverge_1797823536806.jpg';

interface PetalSpec {
  x: string;
  y: string;
  size: number;
  rotate: number;
  opacity: number;
  flip?: boolean;
  tint: 'light' | 'mid' | 'deep';
}

const PASTEL_ROSE_PETALS: PetalSpec[] = [
  // Top-left cluster framing "ढाई अक्षर"
  { x: '7%', y: '6%', size: 17, rotate: -38, opacity: 0.9, tint: 'light' },
  { x: '17%', y: '4%', size: 12, rotate: 24, opacity: 0.78, tint: 'mid' },
  { x: '4%', y: '18%', size: 14, rotate: 52, opacity: 0.85, tint: 'mid', flip: true },
  { x: '12%', y: '27%', size: 11, rotate: -18, opacity: 0.75, tint: 'deep' },
  // Top-right cluster gracefully balancing the title
  { x: '84%', y: '5%', size: 16, rotate: 42, opacity: 0.88, tint: 'light', flip: true },
  { x: '74%', y: '3%', size: 11, rotate: -28, opacity: 0.72, tint: 'mid' },
  { x: '89%', y: '17%', size: 15, rotate: -55, opacity: 0.86, tint: 'mid' },
  { x: '80%', y: '28%', size: 12, rotate: 31, opacity: 0.8, tint: 'deep', flip: true },
  // Delicate airy petals drifting near "प्यार के" & upper horizon
  { x: '22%', y: '34%', size: 10, rotate: 68, opacity: 0.68, tint: 'light' },
  { x: '70%', y: '35%', size: 11, rotate: -62, opacity: 0.72, tint: 'light', flip: true },
  { x: '48%', y: '5%', size: 9, rotate: 12, opacity: 0.62, tint: 'mid' },
  { x: '8%', y: '38%', size: 9, rotate: -44, opacity: 0.64, tint: 'light' },
  { x: '91%', y: '33%', size: 10, rotate: 49, opacity: 0.66, tint: 'mid', flip: true },
];

const RosePetalIcon: React.FC<{ tint: PetalSpec['tint']; idSuffix: number }> = ({
  tint,
  idSuffix,
}) => {
  const gradId = `pastel-petal-grad-${idSuffix}`;
  const stops =
    tint === 'light'
      ? { c0: '#FFF4F6', c1: '#F7C6D0', c2: '#E796AA' }
      : tint === 'mid'
        ? { c0: '#FDE8EC', c1: '#F2AEBD', c2: '#DA7B93' }
        : { c0: '#F9D6DE', c1: '#E895AA', c2: '#C7657F' };

  return (
    <svg viewBox="0 0 32 32" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={stops.c0} />
          <stop offset="58%" stopColor={stops.c1} />
          <stop offset="100%" stopColor={stops.c2} />
        </radialGradient>
      </defs>
      {/* Organic soft-cupped rose petal silhouette */}
      <path
        d="M16 2 C23 3, 29 10, 27 19 C25 25, 20 29, 15.5 30 C11 29, 5 24, 5 16 C5 9, 10 3, 16 2 Z"
        fill={`url(#${gradId})`}
      />
      {/* Delicate inner curl & petal highlight */}
      <path
        d="M16 5 C12 9, 11 17, 14 25"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.1"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M18 6 C22 10, 23 18, 17 26"
        stroke="rgba(162,62,88,0.16)"
        strokeWidth="0.9"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};

export const UpcomingBookCover: React.FC = () => {
  return (
    <div className="relative w-56 sm:w-64 aspect-[3/4] shrink-0 rounded-xl overflow-hidden border border-[#C9A042]/70 bg-[#FFFDFB] shadow-[0_18px_38px_-14px_rgba(68,16,32,0.34)] select-none">
      {/* Base painted book cover artwork */}
      <img
        src={upcomingBookCoverUrl}
        alt="Upcoming Book — ढाई अक्षर प्यार के"
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover object-center"
      />

      {/* Soft translucent blush-ivory veil solely in upper title zone for velvety lettering legibility */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-[#FFFDFD]/55 via-[#FFF6F7]/30 to-transparent"
        aria-hidden="true"
      />

      {/* Subtle delicate inner gold book-cover border frame */}
      <div
        className="pointer-events-none absolute inset-2 rounded-lg border border-[#C9A042]/38"
        aria-hidden="true"
      />

      {/* Tiny pastel pinkish rose petals arranged organically around the Hindi title */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {PASTEL_ROSE_PETALS.map((petal, idx) => (
          <span
            key={idx}
            className="absolute block"
            style={{
              left: petal.x,
              top: petal.y,
              width: `${petal.size}px`,
              height: `${petal.size}px`,
              opacity: petal.opacity,
              transform: `rotate(${petal.rotate}deg)${petal.flip ? ' scaleX(-1)' : ''}`,
              filter: 'drop-shadow(0 1px 1.5px rgba(132,38,62,0.14))',
            }}
          >
            <RosePetalIcon tint={petal.tint} idSuffix={idx} />
          </span>
        ))}
      </div>

      {/* Ornate Hindi Brush Calligraphy Title nestled cleanly in top open canvas */}
      <div className="pointer-events-none absolute inset-x-0 top-[7%] sm:top-[8%] px-4 flex flex-col items-center text-center">
        {/* Delicate top antique-gold flourish */}
        <svg viewBox="0 0 120 12" className="w-24 sm:w-28 h-2.5 mb-1 opacity-85" fill="none" aria-hidden="true">
          <path d="M4 6 H48" stroke="#C5935A" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M72 6 H116" stroke="#C5935A" strokeWidth="0.9" strokeLinecap="round" />
          <path
            d="M60 1.5 L64 6 L60 10.5 L56 6 Z"
            fill="#DC889B"
            stroke="#B67C46"
            strokeWidth="0.7"
          />
          <circle cx="51" cy="6" r="1.2" fill="#C5935A" />
          <circle cx="69" cy="6" r="1.2" fill="#C5935A" />
        </svg>

        <h4
          className="font-brush-calligraphy font-bold text-[1.72rem] sm:text-[1.95rem] leading-[1.22] tracking-[0.01em] text-[#7A182B]"
          style={{
            textShadow: '0 1px 0 rgba(255,255,255,0.85), 0 3px 10px rgba(162,48,76,0.18)',
          }}
        >
          ढाई अक्षर
        </h4>

        <div className="relative -mt-0.5 flex items-center justify-center gap-1.5">
          <span
            className="font-brush-calligraphy font-bold text-[1.5rem] sm:text-[1.72rem] leading-[1.2] text-[#A22947]"
            style={{
              textShadow: '0 1px 0 rgba(255,255,255,0.85), 0 3px 10px rgba(162,48,76,0.16)',
            }}
          >
            प्यार के
          </span>
        </div>

        {/* Delicate bottom heart-vine ornament */}
        <svg viewBox="0 0 120 14" className="w-28 sm:w-32 h-3 mt-1 opacity-80" fill="none" aria-hidden="true">
          <path d="M10 7 Q32 2 52 7" stroke="#C88E68" strokeWidth="0.85" strokeLinecap="round" />
          <path d="M68 7 Q88 2 110 7" stroke="#C88E68" strokeWidth="0.85" strokeLinecap="round" />
          <path
            d="M60 11.2 C56 8.2, 54.5 5.4, 56.8 3.6 C58.3 2.4, 59.6 3.2, 60 4.2 C60.4 3.2, 61.7 2.4, 63.2 3.6 C65.5 5.4, 64 8.2, 60 11.2 Z"
            fill="#DC7D96"
          />
        </svg>
      </div>

      {/* Subtle realistic hardcover spine binding crease along left edge */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-[#3D121F]/22 via-white/22 to-transparent"
        aria-hidden="true"
      />
    </div>
  );
};
