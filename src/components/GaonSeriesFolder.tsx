import React from 'react';
import { ArrowRight, Folder } from 'lucide-react';
import { GAON_SERIES_CHAPTERS } from '../data/gaonSeriesPoems';

interface GaonSeriesFolderProps {
  onOpenFolder: () => void;
}

export const GaonSeriesFolder: React.FC<GaonSeriesFolderProps> = ({ onOpenFolder }) => {
  const count = GAON_SERIES_CHAPTERS.length;

  return (
    <section aria-label="अवध गँवई शृंखला — गाँव की 10 कविताएँ" className="pt-1">
      <div className="flex items-end pl-4 sm:pl-6">
        <button
          type="button"
          onClick={onOpenFolder}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-t-xl border border-b-0 border-[#D6C7B2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 bg-[#F5EFE4] text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
        >
          <Folder className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
          <span className="tabular-nums">गँवई शृंखला फ़ोल्डर ({count} अध्याय)</span>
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
                  d="M14 55 C28 48, 52 48, 66 55"
                  stroke="#9A3412"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <path
                  d="M22 52 L22 33 L40 21 L58 33 L58 52"
                  stroke="#1C1917"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  fill="#EFE6D6"
                />
                <path
                  d="M35 52 L35 39 C35 36.5, 45 36.5, 45 39 L45 52"
                  stroke="#9A3412"
                  strokeWidth="1.9"
                  fill="#FBF7F0"
                />
                <circle cx="57" cy="21" r="4.5" stroke="#9A3412" strokeWidth="1.6" />
                <path
                  d="M12 62 C26 60, 54 60, 68 62"
                  stroke="#1C1917"
                  strokeWidth="1.3"
                  strokeOpacity="0.45"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-ui-hi text-[#78716C]">
                सुल्तानपुर से प्रयागराज अंचल · अवधी-हिंदी ग्राम्य काव्य शृंखला व नक़्शा
              </p>

              <h2 className="font-brush-calligraphy font-bold text-3xl sm:text-4xl text-[#1C1917] leading-tight text-balance group-hover:text-[#9A3412] transition-colors">
                अवध गँवई शृंखला — अपना गाँव
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#57534E]">
                <span className="tabular-nums">{count} कविताएँ</span>
                <span aria-hidden="true">·</span>
                <span>गाँव के इंटरैक्टिव नक़्शे व सरल हिंदी अर्थ सहित</span>
                <span aria-hidden="true">·</span>
                <span>मौर्या साहब</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start lg:self-center">
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#9A3412] text-[#FBF7F0] group-hover:bg-[#7C2D12] text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0">
              <span>नक़्शा व शृंखला खोलें</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </button>
      </div>
    </section>
  );
};
