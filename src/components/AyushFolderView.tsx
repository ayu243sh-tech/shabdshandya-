import React from 'react';
import { ArrowLeft, ArrowRight, Feather, Lock } from 'lucide-react';
import { Poem } from '../types/poetry';
import { SceneryStage } from './SceneryStage';

interface AyushFolderViewProps {
  poems: Poem[];
  onOpenPoem: (poem: Poem) => void;
  onLockAyush?: () => void;
  onBack: () => void;
}

const AYUSH_DESK_URL =
  '/src/assets/images/scenery_study_lamp_1796558922823.jpg';

export const AyushFolderView: React.FC<AyushFolderViewProps> = ({
  poems,
  onOpenPoem,
  onLockAyush,
  onBack,
}) => {
  return (
    <div className="min-h-screen bg-[#F3EEE4]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
        {/* Top Return Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FAF6EE] hover:bg-[#EAE1D0] text-[#1C1917] border border-[#D4C7B2] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            <span>मौर्या साहब फ़ोल्डर पर लौटें</span>
          </button>

          <div className="flex items-center gap-3">
            <span className="text-xs font-ui-hi text-[#57534E] tabular-nums">
              {poems.length} व्यक्तिगत रचनाएँ
            </span>

            {onLockAyush && (
              <button
                type="button"
                onClick={onLockAyush}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] hover:bg-[#292524] text-[#FBF7F0] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Ayush लॉक करें</span>
              </button>
            )}
          </div>
        </div>

        {/* Deep Manuscript Ink Hero Banner */}
        <section className="bg-[#1E1B18] text-[#FBF7F0] border border-[#383129] rounded-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-ui-hi text-[#F59E0B]">
                  आयुष मौर्या का निजी पांडुलिपि कक्ष · आत्मचिंतन, पश्चात्ताप व क़लम की डायरी
                </p>

                <h1 className="font-brush-calligraphy font-bold text-4xl sm:text-5xl text-[#FBF7F0] leading-tight text-balance">
                  Ayush
                </h1>

                <p className="font-prose-hi text-base sm:text-lg text-[#D6CFC2] leading-relaxed max-w-2xl">
                  जहाँ शब्द किसी दिखावे के लिए नहीं, बल्कि रात के सन्नाटे में अपने ही मन से सच बोलने के लिए लिखे गए हैं। अधूरी नींद, पूरी यादें, अपनों से की गई क्षमा-याचना, तन्हाई की शामें और वह क़लम जिसने बिना किसी सवाल के हर अनकहा बोझ सँभाला।
                </p>
              </div>

              <blockquote className="py-4 border-y border-[#383129] font-prose-hi italic text-base sm:text-lg text-[#FDE68A] leading-relaxed">
                “जब कोई न हो पास, यह काग़ज़ पर सुकून बिछा देती है—मेरी दोस्त, मेरी क़लम—बिखरे दिल को फिर से बुन देती है।”
              </blockquote>

              <div className="flex flex-wrap items-center gap-3 text-xs font-ui-hi text-[#A8A29E]">
                <span>रात की डायरी</span>
                <span aria-hidden="true">·</span>
                <span>आत्मस्वीकार और क्षमा</span>
                <span aria-hidden="true">·</span>
                <span>मेरी दोस्त, मेरी क़लम</span>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[250px] lg:min-h-full bg-[#141210] border-t lg:border-t-0 lg:border-l border-[#383129]">
              <img
                src={AYUSH_DESK_URL}
                alt="खुली खिड़की के पास पुराने काग़ज़, दवात-क़लम और पीतल का लैंप"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#141210]/90 via-[#141210]/45 to-transparent text-[#FBF7F0]">
                <p className="text-xs font-ui-hi text-[#FCD34D]">
                  लेखन मेज़ और अर्धरात्रि का मौन
                </p>
                <p className="font-display-hi text-lg leading-snug mt-0.5">
                  अधूरी नींद, पूरी यादें और क़लम
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Ayush Personal & Reflective Poems Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D4C7B2]">
            <div className="flex items-center gap-2">
              <Feather className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
              <h2 className="font-display-hi text-xl sm:text-2xl text-[#1C1917]">
                आयुष की डायरी व मर्मस्पर्शी नज़्में
              </h2>
            </div>
            <span className="text-xs font-ui-hi text-[#57534E] tabular-nums">
              {poems.length} रचनाएँ
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {poems.map((poem) => (
              <article
                key={poem.id}
                className="group bg-[#FAF6EE] border border-[#D4C7B2] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#9A3412]/50 transition-colors"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenPoem(poem)}
                    className="relative aspect-[16/10] w-full overflow-hidden block text-left"
                  >
                    <SceneryStage
                      sceneryUrl={poem.sceneryUrl}
                      scenerySvg={poem.scenerySvg}
                      preferSvg={Boolean(poem.scenerySvg)}
                      sceneryCaption={poem.sceneryCaption}
                      title={poem.title}
                      variant="card"
                      className="w-full h-full group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </button>
                  <div className="p-5">
                    <button
                      type="button"
                      onClick={() => onOpenPoem(poem)}
                      className="text-left block w-full"
                    >
                      <h3 className="font-display-hi text-xl text-[#1C1917] group-hover:text-[#9A3412] transition-colors leading-snug">
                        {poem.title}
                      </h3>
                    </button>
                    <p className="font-prose-hi text-xs text-[#9A3412] mt-1 mb-2">
                      {poem.poetName}
                    </p>
                    <p className="font-prose-hi text-sm text-[#57534E] leading-relaxed line-clamp-2">
                      {poem.lines.slice(0, 2).join('\n')}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[#D4C7B2] flex items-center justify-between text-xs font-ui-hi">
                  <button
                    type="button"
                    onClick={() => onOpenPoem(poem)}
                    className="inline-flex items-center gap-1.5 font-medium text-[#9A3412] hover:underline whitespace-nowrap"
                  >
                    <span>कविता पढ़ें</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="text-[#78716C] tabular-nums">
                    {poem.lines.length} पंक्तियाँ
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
