import React from 'react';

interface CalligraphyLogoProps {
  size?: 'sm' | 'lg';
}

export const CalligraphyLogo: React.FC<CalligraphyLogoProps> = ({ size = 'sm' }) => {
  const isLarge = size === 'lg';

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${
        isLarge ? 'gap-3.5' : 'gap-2.5'
      }`}
      aria-label="शब्दसंध्या"
    >
      {/* Bespoke Reed-Pen (Kalam) & Dusk Crescent Calligraphy Seal */}
      <svg
        viewBox="0 0 48 48"
        className={isLarge ? 'w-11 h-11 shrink-0' : 'w-8 h-8 shrink-0'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Subtle midnight-indigo & antique gold ring */}
        <circle
          cx="24"
          cy="24"
          r="21"
          stroke="#121B36"
          strokeWidth="1.35"
          strokeOpacity="0.45"
        />
        {/* Sweeping calligraphic shirorekha flourish */}
        <path
          d="M10 15.5 C17 13.8, 31 13.8, 39 15.2"
          stroke="#121B36"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Calligraphic Devanagari 'श' + reed-pen stroke motif */}
        <path
          d="M15.5 19.5 C15.5 23.5, 20.5 24, 21.5 20.5 C22.5 17, 17 16.5, 16.5 20 C16 24.5, 21 29.5, 14 33"
          stroke="#121B36"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Vertical stem & dusk curve */}
        <path
          d="M27.5 15.2 L27.5 33.5"
          stroke="#121B36"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Reed-pen nib / New Year crescent */}
        <path
          d="M32 23.5 C34.8 25.2, 35.5 29.5, 32.5 32.2 C30.5 34, 27.5 33.8, 27.5 33.8"
          stroke="#B88728"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Champagne-gold star bindu */}
        <circle cx="34.5" cy="19.8" r="2.2" fill="#C9A042" />
      </svg>

      {/* Calligraphic Devanagari Wordmark */}
      <span className="inline-flex flex-col leading-none">
        <span
          className={`font-display-hi tracking-normal text-[#121B36] ${
            isLarge ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'
          }`}
        >
          शब्द<span className="text-[#A97B1E]">संध्या</span>
        </span>
      </span>
    </span>
  );
};
