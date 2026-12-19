import React from 'react';

const BandagedHeartIcon: React.FC = () => (
  <svg
    viewBox="0 0 36 32"
    className="w-7 h-7 mx-auto"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Bandaged heart"
    role="img"
  >
    <path
      d="M18 29.2C17.4 29.2 4 21.1 4 10.6C4 6.2 7.4 2.8 11.7 2.8C14.4 2.8 16.7 4.2 18 6.4C19.3 4.2 21.6 2.8 24.3 2.8C28.6 2.8 32 6.2 32 10.6C32 21.1 18.6 29.2 18 29.2Z"
      fill="#C81E1E"
      stroke="#7F1D1D"
      strokeWidth="1.2"
    />
    <path
      d="M8.1 7.6L26.8 18.9L24.5 22.8L5.8 11.5L8.1 7.6Z"
      fill="#FBF7F0"
      stroke="#DDD3C2"
      strokeWidth="0.8"
    />
    <path
      d="M25.1 6.7L9.3 19.6L12.1 23L27.9 10.1L25.1 6.7Z"
      fill="#FBF7F0"
      stroke="#D6C7B2"
      strokeWidth="0.8"
    />
    <circle cx="15.5" cy="14" r="0.6" fill="#C7B8A1" />
    <circle cx="18.2" cy="12.5" r="0.6" fill="#C7B8A1" />
    <circle cx="18.4" cy="15.4" r="0.6" fill="#C7B8A1" />
    <circle cx="21" cy="13.9" r="0.6" fill="#C7B8A1" />
  </svg>
);

export const DatedNotesSection: React.FC = () => {
  return (
    <section
      aria-label="19 December 2026 and 20 December 2026 Notes"
      className="pb-10 border-b border-[#DDD3C2]"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        {/* 19 December 2026 */}
        <article className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="pb-3 border-b border-[#DDD3C2]">
            <h2 className="font-display-hi text-2xl sm:text-3xl text-[#1C1917] tracking-wide">
              19 December 2026
            </h2>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-2">
            <p className="font-prose-hi text-xl sm:text-2xl font-medium text-[#991B1B] leading-snug">
              ‘Sometimes efforts are useless’
            </p>

            <BandagedHeartIcon />

            <blockquote className="font-prose-hi text-base sm:text-lg leading-relaxed space-y-1">
              <p className="text-[#1C1917] font-semibold">
                “When you love someone more than they deserve,
              </p>
              <p className="text-[#6B4A1E] font-medium">
                Surely they will hurt you more than you deserve.”
              </p>
            </blockquote>
          </div>
        </article>

        {/* 20 December 2026 */}
        <article className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="pb-3 border-b border-[#DDD3C2]">
            <h2 className="font-display-hi text-2xl sm:text-3xl text-[#1C1917] tracking-wide">
              20 December 2026
            </h2>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-2">
            <div className="font-prose-hi text-base sm:text-lg text-[#1C1917] font-medium leading-relaxed">
              <p>If a person can love you Unconditionally, then</p>
              <p>That person can hate you Unbelievable also !</p>
            </div>

            <p className="font-prose-hi text-xl sm:text-2xl font-semibold text-[#1E1B75] leading-snug">
              Because !
            </p>

            <blockquote className="border-l-[3px] border-[#1C1917] pl-4 text-left font-prose-hi text-base sm:text-lg font-medium text-[#7F1D1D] leading-relaxed">
              <p>“A beautiful mirror can turn into,</p>
              <p>Dangerous weapon when broken.”</p>
            </blockquote>
          </div>
        </article>
      </div>
    </section>
  );
};
