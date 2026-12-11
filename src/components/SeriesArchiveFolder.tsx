import React from 'react';
import { ArrowRight, Folder } from 'lucide-react';

export type SeriesEmblemVariant = 'school' | 'sangam' | 'ghat';

interface SeriesArchiveFolderProps {
  ariaLabel: string;
  folderTabLabel: string;
  regionSubtitle: string;
  title: string;
  summaryText: string;
  chapterCount: number;
  emblemVariant: SeriesEmblemVariant;
  onOpenFolder: () => void;
}

const FolderEmblem: React.FC<{ variant: SeriesEmblemVariant }> = ({ variant }) => {
  if (variant === 'school') {
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16" fill="none" aria-hidden="true">
        <path
          d="M16 24 C26 20, 36 22, 40 26 C44 22, 54 20, 64 24 L64 56 C54 52, 44 54, 40 58 C36 54, 26 52, 16 56 Z"
          fill="#EFE6D6"
          stroke="#1C1917"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <line x1="40" y1="26" x2="40" y2="58" stroke="#9A3412" strokeWidth="1.6" />
        <line x1="22" y1="33" x2="34" y2="33" stroke="#57534E" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="22" y1="41" x2="34" y2="41" stroke="#57534E" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="46" y1="33" x2="58" y2="33" stroke="#57534E" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="52" cy="44" r="5.5" stroke="#9A3412" strokeWidth="1.7" />
        <path d="M52 44 L56 41" stroke="#9A3412" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 'sangam') {
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16" fill="none" aria-hidden="true">
        <path
          d="M27 29 L53 29 L48 51 C47.5 53.5, 32.5 53.5, 32 51 Z"
          fill="#EFE6D6"
          stroke="#9A3412"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M34 23 C32 19, 36 16, 34 12 M41 22 C39 18, 43 15, 41 11 M48 23 C46 19, 50 16, 48 12"
          stroke="#1C1917"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
        <path
          d="M14 60 C26 56, 36 63, 48 59 C56 56.5, 62 58, 66 60"
          stroke="#0F766E"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M18 66 C30 63, 44 68, 62 65"
          stroke="#0F766E"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" className="w-16 h-16" fill="none" aria-hidden="true">
      <path
        d="M40 16 C44 22, 45 27, 40 31 C35 27, 36 22, 40 16 Z"
        fill="#9A3412"
        stroke="#9A3412"
        strokeWidth="1.2"
      />
      <path
        d="M24 34 C29 42, 51 42, 56 34 C49 36.5, 31 36.5, 24 34 Z"
        fill="#EFE6D6"
        stroke="#1C1917"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M16 49 L64 49 M20 56 L60 56"
        stroke="#78716C"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M14 64 C26 61, 38 66, 50 63 C57 61.5, 62 63, 66 64"
        stroke="#0F766E"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const SeriesArchiveFolder: React.FC<SeriesArchiveFolderProps> = ({
  ariaLabel,
  folderTabLabel,
  regionSubtitle,
  title,
  summaryText,
  chapterCount,
  emblemVariant,
  onOpenFolder,
}) => {
  return (
    <section aria-label={ariaLabel} className="pt-1">
      <div className="flex items-end pl-4 sm:pl-6">
        <button
          type="button"
          onClick={onOpenFolder}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-t-xl border border-b-0 border-[#D6C7B2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 bg-[#F5EFE4] text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
        >
          <Folder className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
          <span className="tabular-nums">
            {folderTabLabel} ({chapterCount} अध्याय)
          </span>
        </button>
      </div>

      <div className="bg-[#F5EFE4] border border-[#D6C7B2] rounded-2xl rounded-tl-none overflow-hidden transition-colors">
        <button
          type="button"
          onClick={onOpenFolder}
          className="w-full text-left px-6 sm:px-10 py-7 sm:py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:bg-[#EFE6D6]/70 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3412]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="shrink-0 relative flex items-center justify-center w-20 h-20 rounded-xl bg-[#FBF7F0] border border-[#DDD3C2]">
              <FolderEmblem variant={emblemVariant} />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-ui-hi text-[#78716C]">{regionSubtitle}</p>

              <h2 className="font-brush-calligraphy font-bold text-3xl sm:text-4xl text-[#1C1917] leading-tight text-balance group-hover:text-[#9A3412] transition-colors">
                {title}
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#57534E]">
                <span className="tabular-nums">{chapterCount} कविताएँ</span>
                <span aria-hidden="true">·</span>
                <span>{summaryText}</span>
                <span aria-hidden="true">·</span>
                <span>मौर्या साहब</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start lg:self-center">
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9A3412] text-[#FBF7F0] group-hover:bg-[#7C2D12] text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0">
              <span>फ़ोल्डर खोलें</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </button>
      </div>
    </section>
  );
};
