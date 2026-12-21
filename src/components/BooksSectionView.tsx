import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  X,
} from 'lucide-react';
import { DHAI_AKSHAR_BOOK } from '../data/dhaiAksharBookData';
import {
  BookCoverArt,
  InteractiveFoldBook,
} from './InteractiveFoldBook';

export { BookCoverArt };

const STORAGE_BOOKMARK_KEY = 'shabdsandhya_dhai_akshar_bookmark_v1';
const STORAGE_LAST_PAGE_KEY = 'shabdsandhya_dhai_akshar_last_page_v1';

interface BooksSectionViewProps {
  onBackHome: () => void;
  initialOpen?: boolean;
}

export const BooksSectionView: React.FC<BooksSectionViewProps> = ({
  onBackHome,
  initialOpen = false,
}) => {
  const { pages, toc } = DHAI_AKSHAR_BOOK;
  const totalPages = pages.length;

  const [isBookOpen, setIsBookOpen] = useState<boolean>(initialOpen);
  const [showTocDrawer, setShowTocDrawer] = useState<boolean>(false);

  const [bookmarkPage, setBookmarkPage] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BOOKMARK_KEY);
      if (!raw) return null;
      const n = Number(raw);
      return Number.isInteger(n) && n >= 1 && n <= totalPages ? n : null;
    } catch {
      return null;
    }
  });

  // 0 = Cover Page, 1..totalPages = Story Pages
  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_LAST_PAGE_KEY);
      if (!raw) return 0;
      const n = Number(raw);
      return Number.isInteger(n) && n >= 0 && n <= totalPages ? n : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LAST_PAGE_KEY, String(currentIndex));
    } catch {
      // ignore storage errors
    }
  }, [currentIndex]);

  const jumpToPage = useCallback(
    (pageNum: number) => {
      const clamped = Math.max(0, Math.min(totalPages, pageNum));
      setCurrentIndex(clamped);
      setShowTocDrawer(false);
    },
    [totalPages]
  );

  // Keyboard navigation while reading
  useEffect(() => {
    if (!isBookOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(totalPages, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape' && showTocDrawer) {
        setShowTocDrawer(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBookOpen, showTocDrawer, totalPages]);

  const handleToggleBookmark = () => {
    if (currentIndex <= 0) return;
    const next = bookmarkPage === currentIndex ? null : currentIndex;
    setBookmarkPage(next);
    try {
      if (next === null) localStorage.removeItem(STORAGE_BOOKMARK_KEY);
      else localStorage.setItem(STORAGE_BOOKMARK_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  };

  // Shelf / Library Showcase
  if (!isBookOpen) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DDD3C2]">
          <div className="space-y-1">
            <p className="text-xs font-ui-hi text-[#9A3412]">
              शब्दसंध्या पुस्तक-कोश · सचित्र उपन्यास संस्करण
            </p>
            <h1 className="font-display-hi text-3xl sm:text-4xl text-[#1C1917]">
              पुस्तकें
            </h1>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F5EFE4] hover:bg-[#EAE1D0] text-[#1C1917] border border-[#D4C7B2] text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            <span>काव्य संग्रह पर लौटें</span>
          </button>
        </div>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-[270px] sm:w-[315px]">
              <InteractiveFoldBook
                pages={pages}
                currentIndex={currentIndex}
                onIndexChange={setCurrentIndex}
                compact
                onJumpToPage={(p) => {
                  jumpToPage(p);
                  setIsBookOpen(true);
                }}
                onReturnToCover={() => setCurrentIndex(0)}
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-ui-hi text-[#78716C] tabular-nums">
                <span>सचित्र उपन्यास</span>
                <span aria-hidden="true">·</span>
                <span>भाग 1 एवं भाग 2</span>
                <span aria-hidden="true">·</span>
                <span>{totalPages} पृष्ठ</span>
              </div>

              <h2 className="font-brush-calligraphy font-bold text-4xl sm:text-5xl text-[#7C1D28] leading-tight">
                ढाई अक्षर प्यार के
              </h2>

              <p className="font-prose-hi text-lg text-[#9A3412]">
                आशीष (मौर्या साहब) और रिया की अनकही दास्तान
              </p>
            </div>

            <p className="font-prose-hi text-base sm:text-[17px] text-[#44403C] leading-relaxed max-w-xl">
              पन्ने को कहीं से भी पकड़कर अपनी उँगली या माउस से खींचिए—जितना चाहें मोड़िए, आधा खोलकर देखिए, या पूरा पलटकर नीचे समेट दीजिए। पूरी किताब हमेशा अपने असली 3:4 उपन्यास आकार में खुली रहती है।
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIsBookOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#3B121B] hover:bg-[#521A26] text-[#FCEBD2] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-[#F5D6A1]" aria-hidden="true" />
                <span>
                  {currentIndex > 0
                    ? `बड़े व्यू में पढ़ें (पृष्ठ ${currentIndex})`
                    : 'बड़े व्यू में खोलें'}
                </span>
              </button>

              {currentIndex > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    jumpToPage(0);
                    setIsBookOpen(true);
                  }}
                  className="px-4 py-3 rounded-lg border border-[#D4C7B2] bg-[#F5EFE4] hover:bg-[#EAE1D0] text-[#1C1917] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  कवर से शुरू करें
                </button>
              )}

              {bookmarkPage !== null && (
                <button
                  type="button"
                  onClick={() => {
                    jumpToPage(bookmarkPage);
                    setIsBookOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border border-[#C9B387] bg-[#F6ECD2] hover:bg-[#EFE0BE] text-[#3B121B] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums"
                >
                  <BookmarkCheck className="w-4 h-4 text-[#7C1D28]" aria-hidden="true" />
                  <span>बुकमार्क (पृष्ठ {bookmarkPage})</span>
                </button>
              )}
            </div>

            <div className="pt-5 border-t border-[#DDD3C2] space-y-3">
              <p className="text-xs font-ui-hi font-medium text-[#57534E]">
                प्रमुख अध्याय — सीधे किसी भी पृष्ठ पर जाएँ
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5">
                {toc.slice(0, 10).map((entry) => (
                  <button
                    key={`${entry.part}-${entry.chapterLabel}-${entry.pageNumber}`}
                    type="button"
                    onClick={() => {
                      jumpToPage(entry.pageNumber);
                      setIsBookOpen(true);
                    }}
                    className="flex items-baseline justify-between gap-2 text-left py-1 border-b border-dotted border-[#D4C7B2] hover:text-[#7C1D28] transition-colors"
                  >
                    <span className="font-prose-hi text-xs sm:text-[13px] truncate">
                      {entry.title}
                    </span>
                    <span className="text-[11px] font-ui-hi text-[#78716C] tabular-nums shrink-0">
                      पृ. {entry.pageNumber}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Dedicated Large Single-Stack Novel Reader (Full 3:4 Aspect Ratio, Drag Anywhere to Fold)
  return (
    <div className="min-h-[calc(100vh-72px)] bg-gradient-to-b from-[#EDE4D3] via-[#E4D9C5] to-[#DFD2BA] flex flex-col justify-between py-4 sm:py-6 px-3 sm:px-6 overflow-x-clip">
      {/* Slim Reader Header */}
      <div className="max-w-[760px] w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4">
        <button
          type="button"
          onClick={() => {
            setShowTocDrawer(false);
            setIsBookOpen(false);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border border-[#D4C7B2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#7C1D28]" aria-hidden="true" />
          <span>पुस्तक-कोश</span>
        </button>

        <p className="font-brush-calligraphy font-bold text-lg sm:text-xl text-[#7C1D28] truncate">
          ढाई अक्षर प्यार के
        </p>

        <div className="flex items-center gap-2 shrink-0">
          {currentIndex > 0 && (
            <button
              type="button"
              onClick={handleToggleBookmark}
              aria-label={bookmarkPage === currentIndex ? 'Remove bookmark' : 'Bookmark page'}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-ui-hi font-medium transition-colors whitespace-nowrap ${
                bookmarkPage === currentIndex
                  ? 'bg-[#3B121B] text-[#FCEBD2] border-[#3B121B]'
                  : 'bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border-[#D4C7B2]'
              }`}
            >
              {bookmarkPage === currentIndex ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-[#F5D6A1]" aria-hidden="true" />
              ) : (
                <Bookmark className="w-3.5 h-3.5 text-[#7C1D28]" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">बुकमार्क</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTocDrawer((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#1C1917] border border-[#D4C7B2] text-xs font-ui-hi font-medium transition-colors whitespace-nowrap"
          >
            <List className="w-3.5 h-3.5 text-[#7C1D28]" aria-hidden="true" />
            <span>विषय-सूची</span>
          </button>
        </div>
      </div>

      {/* Main Full 3:4 Single-Stack Book Stage */}
      <div className="flex-1 flex items-center justify-center py-2 relative">
        <button
          type="button"
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex <= 0}
          aria-label="Previous page"
          className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#3B121B] border border-[#D4C7B2] shadow-sm disabled:opacity-30 transition-colors mr-6 shrink-0"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="w-[min(90vw,430px)]">
          <InteractiveFoldBook
            pages={pages}
            currentIndex={currentIndex}
            onIndexChange={setCurrentIndex}
            onJumpToPage={jumpToPage}
            onReturnToCover={() => setCurrentIndex(0)}
          />
        </div>

        <button
          type="button"
          onClick={() => setCurrentIndex((prev) => Math.min(totalPages, prev + 1))}
          disabled={currentIndex >= totalPages}
          aria-label="Next page"
          className="hidden sm:flex items-center justify-center w-11 h-11 rounded-full bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#3B121B] border border-[#D4C7B2] shadow-sm disabled:opacity-30 transition-colors ml-6 shrink-0"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Chapter Index Modal */}
        {showTocDrawer && (
          <div
            className="fixed inset-0 z-50 bg-[#1C0A0F]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setShowTocDrawer(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[82vh] bg-[#F6ECD2] border border-[#C9B387] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-[#CBB489] flex items-center justify-between bg-[#EFE1BF]">
                <h2 className="font-display-hi text-xl text-[#3B121B]">विषय-सूची</h2>
                <button
                  type="button"
                  onClick={() => setShowTocDrawer(false)}
                  aria-label="Close chapters"
                  className="p-1.5 rounded-lg hover:bg-[#E4D1A5] text-[#3B121B]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                <button
                  type="button"
                  onClick={() => jumpToPage(0)}
                  className="w-full text-left py-2 border-b border-dotted border-[#C9B387] text-sm font-prose-hi text-[#3B121B] hover:text-[#7C1D28] flex justify-between"
                >
                  <span>कवर पृष्ठ (Cover)</span>
                  <span className="tabular-nums text-xs text-[#6C543A]">कवर</span>
                </button>

                {([1, 2] as const).map((partNum) => {
                  const list = toc.filter((t) => t.part === partNum);
                  return (
                    <div key={partNum} className="space-y-1.5">
                      <p className="text-xs font-ui-hi font-semibold text-[#7C1D28]">
                        {partNum === 1
                          ? 'भाग १ — अनकहा सिलसिला'
                          : 'भाग २ — नीले पेन से मौन विराम तक'}
                      </p>
                      {list.map((entry) => (
                        <button
                          key={`${entry.part}-${entry.chapterLabel}-${entry.pageNumber}`}
                          type="button"
                          onClick={() => jumpToPage(entry.pageNumber)}
                          className={`w-full text-left py-1.5 border-b border-dotted border-[#C9B387]/70 flex items-baseline justify-between gap-2 text-[13px] font-prose-hi hover:text-[#7C1D28] transition-colors ${
                            currentIndex === entry.pageNumber
                              ? 'text-[#7C1D28] font-semibold'
                              : 'text-[#2B1F14]'
                          }`}
                        >
                          <span className="truncate">
                            {entry.chapterLabel}: {entry.title}
                          </span>
                          <span className="text-[11px] font-ui-hi tabular-nums text-[#6C543A] shrink-0">
                            {entry.pageNumber}
                          </span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Scrubber & Mobile Controls */}
      <div className="max-w-[520px] w-full mx-auto pt-4 flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentIndex <= 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#3B121B] border border-[#D4C7B2] text-xs font-ui-hi font-medium disabled:opacity-35 shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>पिछला</span>
          </button>

          <input
            type="range"
            min={0}
            max={totalPages}
            value={currentIndex}
            onChange={(e) => jumpToPage(Number(e.target.value))}
            aria-label="Jump to page"
            className="flex-1 accent-[#7C1D28] cursor-pointer h-1.5"
          />

          <button
            type="button"
            onClick={() => setCurrentIndex((prev) => Math.min(totalPages, prev + 1))}
            disabled={currentIndex >= totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FBF7F0]/90 hover:bg-[#FBF7F0] text-[#3B121B] border border-[#D4C7B2] text-xs font-ui-hi font-medium disabled:opacity-35 shrink-0"
          >
            <span>अगला</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2.5 text-[11px] font-ui-hi text-[#5C4934] tabular-nums">
          <span>
            {currentIndex === 0
              ? 'कवर पृष्ठ'
              : `पृष्ठ ${currentIndex} / ${totalPages}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>पन्ने को कहीं से भी पकड़कर मोड़ें या स्वाइप करें</span>
        </div>
      </div>
    </div>
  );
};
