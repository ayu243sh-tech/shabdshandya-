import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpenText, ChevronDown, ChevronUp, Feather, Folder, FolderOpen } from 'lucide-react';
import { HindiStory, Poem } from '../types/poetry';
import { isAyushPeedaPoem } from '../services/poetryService';
import { SceneryStage } from './SceneryStage';

interface FounderArchiveFolderProps {
  stories: HindiStory[];
  poems: Poem[];
  onOpenStory: (story: HindiStory) => void;
  onOpenPoem: (poem: Poem) => void;
}

const FOUNDER_STORY_IDS = new Set([
  'story-dhai-aksar-pyaar-ke',
  'story-dhai-aksar-pyaar-ke-part-2',
  'story-bas-ek-bar-tumse-kehna-hai',
]);

function isFounderNameMatch(name: string): boolean {
  const lower = name.trim().toLowerCase();
  return (
    lower.includes('maurya') ||
    lower.includes('मौर्या') ||
    lower.includes('मौरया') ||
    lower.includes('ashish') ||
    lower.includes('आशीष') ||
    lower.includes('ayush') ||
    lower.includes('आयुष')
  );
}

export const FounderArchiveFolder: React.FC<FounderArchiveFolderProps> = ({
  stories,
  poems,
  onOpenStory,
  onOpenPoem,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const founderStories = useMemo(() => {
    const matched = stories.filter(
      (s) => FOUNDER_STORY_IDS.has(s.id) || isFounderNameMatch(s.authorName)
    );
    const order = [
      'story-dhai-aksar-pyaar-ke',
      'story-dhai-aksar-pyaar-ke-part-2',
      'story-bas-ek-bar-tumse-kehna-hai',
    ];
    return matched.sort((a, b) => {
      const ia = order.indexOf(a.id);
      const ib = order.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });
  }, [stories]);

  const founderPoems = useMemo(() => {
    return poems.filter(
      (p) => isFounderNameMatch(p.poetName) || isAyushPeedaPoem(p)
    );
  }, [poems]);

  return (
    <section aria-label="संस्थापक संकलन फ़ोल्डर — मौर्या साहब" className="pt-2">
      {/* Authentic Archival Folder Tab */}
      <div className="flex items-end pl-4 sm:pl-6">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className={`inline-flex items-center gap-2 px-5 py-2 rounded-t-xl border border-b-0 border-[#D6C7B2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 ${
            isOpen
              ? 'bg-[#EFE6D6] text-[#9A3412]'
              : 'bg-[#F5EFE4] text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]'
          }`}
        >
          {isOpen ? (
            <FolderOpen className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
          ) : (
            <Folder className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
          )}
          <span>संस्थापक पांडुलिपि फ़ोल्डर</span>
        </button>
      </div>

      {/* Main Folder Body */}
      <div className="bg-[#F5EFE4] border border-[#D6C7B2] rounded-2xl rounded-tl-none overflow-hidden transition-colors">
        {/* Clickable Calligraphy Brush Cover Header */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="w-full text-left px-6 sm:px-10 py-7 sm:py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:bg-[#EFE6D6]/70 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3412]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* Calligraphic Ink-Brush Emblem & Seal */}
            <div className="shrink-0 relative flex items-center justify-center w-20 h-20 rounded-xl bg-[#FBF7F0] border border-[#DDD3C2]">
              <svg
                viewBox="0 0 80 80"
                className="w-16 h-16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                {/* Ink-wash circular brush stroke */}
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
                {/* Handcrafted fountain-reed nib & ink droplet */}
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
                शब्दसंध्या के संस्थापक की समग्र रचना-वीथिका · कहानियाँ व कविताएँ
              </p>

              {/* Founder Name in Lush Brush Calligraphy Style */}
              <div className="relative inline-block pb-2">
                <h2
                  className="font-brush-calligraphy font-bold text-4xl sm:text-5xl text-[#1C1917] tracking-normal leading-tight select-none group-hover:text-[#9A3412] transition-colors"
                  style={{ textShadow: '0 1px 0 rgba(154, 52, 18, 0.08)' }}
                >
                  मौर्या साहब
                </h2>
                {/* Hand-drawn Calligraphy Brush Swash Underline */}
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
                <span className="tabular-nums">{founderStories.length} चित्रित कहानियाँ</span>
                {founderPoems.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{founderPoems.length} कविताएँ</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>ढाई अक्षर प्यार के (भाग 1 व 2), बस एक बार तुमसे कहना है......, गुनहगार हूँ मैं तुम्हारा, हो सके तो माफ़ करना, बेगुनाह थी वो, पर दर्द मैंने दिया..., माफ़ करना, ऐ दिल!, अधूरी नींद और पूरी यादें, मैं पापी हूँ..., मिर्ची है वो......., मैं और मेरी राधा, राधा है वो मेरी, मैं और वो, मैं और मेरी तन्हाई तथा मेरी दोस्त, मेरी क़लम</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start lg:self-center">
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9A3412] text-[#FBF7F0] group-hover:bg-[#7C2D12] text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0">
              <span>{isOpen ? 'फ़ोल्डर बंद करें' : 'फ़ोल्डर खोलें'}</span>
              {isOpen ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </div>
        </button>

        {/* Expanded Inside-Folder Collection */}
        {isOpen && (
          <div className="border-t border-[#DDD3C2] bg-[#FBF7F0] px-6 sm:px-10 py-8 space-y-8">
            {/* Section 1: Stories by Maurya Sahab */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DDD3C2]">
                <div className="flex items-center gap-2">
                  <BookOpenText className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                  <h3 className="font-display-hi text-xl sm:text-2xl text-[#1C1917]">
                    मौर्या साहब की कहानियाँ व काव्य-कथाएँ
                  </h3>
                </div>
                <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                  {founderStories.length} रचनाएँ
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {founderStories.map((story) => (
                  <article
                    key={story.id}
                    className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#C7B8A1] transition-colors"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenStory(story)}
                        className="relative aspect-[16/9] w-full overflow-hidden block text-left"
                      >
                        <SceneryStage
                          sceneryUrl={story.coverImageUrl}
                          scenerySvg={story.scenes[0]?.sceneSvg}
                          sceneryCaption={story.title}
                          title={story.title}
                          variant="card"
                          preferSvg={Boolean(!story.coverImageUrl && story.scenes[0]?.sceneSvg)}
                          className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                        />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs font-ui-hi text-[#FBF7F0]">
                          <span className="tabular-nums">{story.scenes.length} दृश्य</span>
                          <span>{story.statusText}</span>
                        </div>
                      </button>

                      <div className="p-5">
                        <div className="flex items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-1.5">
                          <span>{story.genre}</span>
                          <span aria-hidden="true">·</span>
                          <span>{story.moods.join(' / ')}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenStory(story)}
                          className="text-left block w-full"
                        >
                          <h4 className="font-display-hi text-xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                            {story.title}
                          </h4>
                        </button>

                        <p className="font-prose-hi text-xs text-[#9A3412] mt-1 mb-2.5">
                          {story.authorName}
                        </p>

                        <p className="font-prose-hi text-sm text-[#57534E] leading-relaxed line-clamp-3">
                          {story.summary}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 py-3 border-t border-[#DDD3C2] flex items-center justify-between text-xs font-ui-hi">
                      <button
                        type="button"
                        onClick={() => onOpenStory(story)}
                        className="inline-flex items-center gap-1.5 font-medium text-[#9A3412] hover:underline whitespace-nowrap"
                      >
                        <span>पूरी कहानी पढ़ें</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="text-[#78716C]">{story.statusText}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Section 2: Poems by Maurya Sahab (from Curated or Firestore collection) */}
            {founderPoems.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DDD3C2]">
                  <div className="flex items-center gap-2">
                    <Feather className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                    <h3 className="font-display-hi text-xl sm:text-2xl text-[#1C1917]">
                      मौर्या साहब की कविताएँ
                    </h3>
                  </div>
                  <span className="text-xs font-ui-hi text-[#78716C] tabular-nums">
                    {founderPoems.length} कविताएँ
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {founderPoems.map((poem) => (
                    <article
                      key={poem.id}
                      className="group bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#C7B8A1] transition-colors"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenPoem(poem)}
                          className="relative aspect-[16/10] w-full overflow-hidden block text-left"
                        >
                          <SceneryStage
                            sceneryUrl={poem.sceneryUrl}
                            sceneryCaption={poem.sceneryCaption}
                            title={poem.title}
                            variant="card"
                            className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                          />
                        </button>
                        <div className="p-5">
                          <div className="flex items-center gap-2 text-xs font-ui-hi text-[#78716C] mb-1.5">
                            <span>{poem.era}</span>
                            <span aria-hidden="true">·</span>
                            <span>{poem.form}</span>
                            <span aria-hidden="true">·</span>
                            <span>{poem.language}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenPoem(poem)}
                            className="text-left block w-full"
                          >
                            <h4 className="font-display-hi text-xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                              {poem.title}
                            </h4>
                          </button>
                          <p className="font-prose-hi text-xs text-[#9A3412] mt-1 mb-2">
                            {poem.poetName}
                          </p>
                          <p className="font-prose-hi text-sm text-[#57534E] leading-relaxed line-clamp-2">
                            {poem.lines.slice(0, 2).join('\n')}
                          </p>
                        </div>
                      </div>
                      <div className="px-5 py-3 border-t border-[#DDD3C2]">
                        <button
                          type="button"
                          onClick={() => onOpenPoem(poem)}
                          className="inline-flex items-center gap-1.5 text-xs font-ui-hi font-medium text-[#9A3412] hover:underline whitespace-nowrap"
                        >
                          <span>कविता पढ़ें</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
