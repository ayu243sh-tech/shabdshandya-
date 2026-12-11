import React, { useMemo } from 'react';
import { ArrowRight, FolderLock, FolderOpen, Lock } from 'lucide-react';
import { HindiStory, Poem } from '../types/poetry';
import { getMauryaFolderPoems, isFounderNameMatch } from '../utils/archiveAccess';

interface FounderArchiveFolderProps {
  stories: HindiStory[];
  poems: Poem[];
  isUnlocked: boolean;
  onOpenFolder: () => void;
}

const FOUNDER_STORY_IDS = new Set([
  'story-dhai-aksar-pyaar-ke',
  'story-dhai-aksar-pyaar-ke-part-2',
  'story-bas-ek-bar-tumse-kehna-hai',
]);

export const FounderArchiveFolder: React.FC<FounderArchiveFolderProps> = ({
  stories,
  poems,
  isUnlocked,
  onOpenFolder,
}) => {
  const founderStoriesCount = useMemo(() => {
    return stories.filter(
      (s) => FOUNDER_STORY_IDS.has(s.id) || isFounderNameMatch(s.authorName)
    ).length;
  }, [stories]);

  const founderPoemsCount = useMemo(() => {
    return getMauryaFolderPoems(poems).length;
  }, [poems]);

  return (
    <section aria-label="संस्थापक संकलन फ़ोल्डर — मौर्या साहब" className="pt-2">
      <div className="flex items-end pl-4 sm:pl-6">
        <button
          type="button"
          onClick={onOpenFolder}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-t-xl border border-b-0 border-[#D6C7B2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 bg-[#F5EFE4] text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
        >
          {isUnlocked ? (
            <FolderOpen className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
          ) : (
            <FolderLock className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
          )}
          <span>संस्थापक पांडुलिपि फ़ोल्डर</span>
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
              <svg
                viewBox="0 0 80 80"
                className="w-16 h-16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M42 10 C59 10, 70 23, 69 41 C68 58, 55 70, 38 69 C21 68, 10 54, 12 36 C13.5 23, 24 13, 35 11"
                  stroke="#9A3412"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeOpacity="0.82"
                />
                <path
                  d="M46 14 C60 17, 67 28, 65 43"
                  stroke="#1C1917"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeOpacity="0.35"
                />
                <path
                  d="M28 53 L41 25 L52 53 L40 47 Z"
                  stroke="#1C1917"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                  fill="#EFE6D6"
                />
                <line x1="40.5" y1="26" x2="40" y2="41" stroke="#9A3412" strokeWidth="1.7" />
                <circle cx="40" cy="41.5" r="2.1" fill="#9A3412" />
                <path
                  d="M20 59 C30 56, 51 56, 61 59.5"
                  stroke="#9A3412"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-ui-hi text-[#78716C]">
                मौर्या साहब का निजी काव्य-संकलन · प्रेम, अनुभूति एवं मूल रचनाएँ
              </p>

              <div className="relative inline-block pb-2">
                <h2
                  className="font-brush-calligraphy font-bold text-4xl sm:text-5xl text-[#1C1917] tracking-normal leading-tight select-none group-hover:text-[#9A3412] transition-colors"
                  style={{ textShadow: '0 1px 0 rgba(154, 52, 18, 0.08)' }}
                >
                  मौर्या साहब
                </h2>
                <svg
                  viewBox="0 0 320 18"
                  className="w-56 sm:w-72 h-3.5 -mt-1 overflow-visible"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10.5 C68 4.2, 185 3.5, 314 8.5 C245 11.2, 128 12.8, 22 14.5"
                    stroke="#9A3412"
                    strokeWidth="2.9"
                    strokeLinecap="round"
                    strokeOpacity="0.88"
                  />
                  <path
                    d="M270 11.5 C292 10.5, 309 9.5, 317 7.8"
                    stroke="#1C1917"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeOpacity="0.45"
                  />
                </svg>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#57534E]">
                <span className="tabular-nums">{founderStoriesCount} कहानियाँ</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{founderPoemsCount} प्रेम व मूल कविताएँ</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isUnlocked
                    ? 'अनलॉक किया हुआ निजी संकलन'
                    : 'पासवर्ड द्वारा सुरक्षित · केवल अधिकृत पाठकों के लिए'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start lg:self-center">
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9A3412] text-[#FBF7F0] group-hover:bg-[#7C2D12] text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0">
              {!isUnlocked && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{isUnlocked ? 'फ़ोल्डर खोलें' : 'पासवर्ड से खोलें'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </button>
      </div>
    </section>
  );
};
