import React from 'react';
import { Sparkles } from 'lucide-react';

interface StarSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  sway: string;
  opacity: number;
}

const GOLD_STARS: StarSpec[] = [
  { left: '4%', size: 5.5, duration: '15s', delay: '-2s', sway: '18px', opacity: 0.45 },
  { left: '11%', size: 3.5, duration: '19s', delay: '-8s', sway: '-14px', opacity: 0.36 },
  { left: '19%', size: 6.5, duration: '14s', delay: '-4s', sway: '22px', opacity: 0.42 },
  { left: '28%', size: 4.5, duration: '21s', delay: '-11s', sway: '-18px', opacity: 0.35 },
  { left: '36%', size: 4, duration: '17s', delay: '-6s', sway: '14px', opacity: 0.3 },
  { left: '44%', size: 5.5, duration: '22s', delay: '-14s', sway: '-20px', opacity: 0.38 },
  { left: '53%', size: 4.5, duration: '16s', delay: '-3s', sway: '18px', opacity: 0.36 },
  { left: '61%', size: 6, duration: '20s', delay: '-9s', sway: '-14px', opacity: 0.42 },
  { left: '70%', size: 3.8, duration: '18s', delay: '-12s', sway: '20px', opacity: 0.32 },
  { left: '78%', size: 5.5, duration: '15s', delay: '-5s', sway: '-18px', opacity: 0.4 },
  { left: '86%', size: 4.5, duration: '23s', delay: '-16s', sway: '16px', opacity: 0.36 },
  { left: '94%', size: 6, duration: '16s', delay: '-7s', sway: '-18px', opacity: 0.44 },
  { left: '23%', size: 3.2, duration: '24s', delay: '-1s', sway: '12px', opacity: 0.3 },
  { left: '66%', size: 3.2, duration: '20s', delay: '-15s', sway: '-12px', opacity: 0.28 },
  { left: '82%', size: 3.8, duration: '19s', delay: '-10s', sway: '14px', opacity: 0.32 },
];

/**
 * Subtle drifting New Year 2027 champagne-gold starlight & silver confetti dust.
 */
export const FestiveSnowfall: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
  >
    {GOLD_STARS.map((star, i) => (
      <span
        key={i}
        className="winter-snowflake absolute top-0 rounded-full"
        style={
          {
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            background:
              i % 3 === 0
                ? 'radial-gradient(circle, rgba(235,198,104,0.92) 0%, rgba(201,160,66,0.2) 72%, transparent 100%)'
                : 'radial-gradient(circle, rgba(212,222,240,0.85) 0%, rgba(140,158,196,0.25) 70%, transparent 100%)',
            boxShadow:
              i % 3 === 0
                ? '0 0 8px rgba(201,160,66,0.55)'
                : '0 0 5px rgba(130,150,195,0.45)',
            animationDuration: star.duration,
            animationDelay: star.delay,
            '--flake-sway': star.sway,
            '--flake-opacity': String(star.opacity),
          } as React.CSSProperties
        }
      />
    ))}
  </div>
);

/**
 * Sleek Midnight-Indigo & Champagne-Gold New Year 2027 header ribbon.
 */
export const FestiveHeaderRibbon: React.FC<{ onOpenContest?: () => void }> = ({
  onOpenContest,
}) => (
  <div className="bg-gradient-to-r from-[#0C1226] via-[#172347] to-[#0C1226] text-[#FBF5E6] border-b border-[#C9A042]/45">
    <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-1.5 flex items-center justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-ui-hi">
      <Sparkles className="w-3.5 h-3.5 text-[#E8C872] shrink-0" aria-hidden="true" />
      <span className="truncate">
        नववर्ष २०२७ की शुभकामनाएँ · नववर्ष काव्य प्रतियोगिता (1 – 10 जनवरी 2027)
      </span>
      <Sparkles className="w-3.5 h-3.5 text-[#E8C872] shrink-0 hidden sm:inline" aria-hidden="true" />
      {onOpenContest && (
        <button
          type="button"
          onClick={onOpenContest}
          className="ml-1 text-[#F0D58C] hover:text-white underline underline-offset-2 font-medium whitespace-nowrap shrink-0 transition-colors"
        >
          भाग लें →
        </button>
      )}
    </div>
  </div>
);

/**
 * Delicate New Year 2027 golden starburst corner emblem.
 */
export const HollyCornerMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 48 48"
    className={`w-8 h-8 pointer-events-none select-none ${className}`}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M24 4 L27.2 20.8 L44 24 L27.2 27.2 L24 44 L20.8 27.2 L4 24 L20.8 20.8 Z"
      fill="url(#nyStarGold)"
      fillOpacity="0.92"
    />
    <path
      d="M24 11 L25.8 22.2 L37 24 L25.8 25.8 L24 37 L22.2 25.8 L11 24 L22.2 22.2 Z"
      fill="#FFF4D2"
      fillOpacity="0.7"
    />
    <circle cx="10" cy="11" r="1.6" fill="#F0D58C" />
    <circle cx="38" cy="12" r="1.3" fill="#E2E8F0" />
    <circle cx="37" cy="36" r="1.5" fill="#F0D58C" />
    <defs>
      <linearGradient id="nyStarGold" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F5DDA0" />
        <stop offset="0.55" stopColor="#C9A042" />
        <stop offset="1" stopColor="#946B1E" />
      </linearGradient>
    </defs>
  </svg>
);
