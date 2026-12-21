import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BookPage,
  DHAI_AKSHAR_COVER_URL,
  DHAI_AKSHAR_DRIED_ROSE_URL,
} from '../data/dhaiAksharBookData';

export interface BookCoverArtProps {
  className?: string;
  compact?: boolean;
}

export const BookCoverArt: React.FC<BookCoverArtProps> = ({
  className = '',
  compact = false,
}) => (
  <div
    className={`relative overflow-hidden select-none bg-[#FFFFFF] ${className}`}
  >
    <img
      src={DHAI_AKSHAR_COVER_URL}
      alt="ढाई अक्षर प्यार के book cover painting"
      referrerPolicy="no-referrer"
      draggable={false}
      className="w-full h-full object-cover object-center pointer-events-none"
    />

    {/* Delicate Bottom Velvet Scrim for Crisp Bottom Imprint */}
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[16%] bg-gradient-to-t from-[#24030B]/80 via-[#24030B]/30 to-transparent"
      aria-hidden="true"
    />

    {/* Realistic Hardcover Spine Hinge Groove */}
    <div
      className="pointer-events-none absolute inset-y-0 left-0 w-[5%] bg-gradient-to-r from-[#3B0F1A]/28 via-[#FFFFFF]/25 to-transparent"
      aria-hidden="true"
    />

    {/* Subtle Rose-Gold Ornamental Frame */}
    <div
      className="pointer-events-none absolute inset-2.5 sm:inset-3 border border-[#9D174D]/25 rounded-[3px]"
      aria-hidden="true"
    />

    {/* Stunning Multi-Tone Hindi Calligraphy Title on Clean White Top */}
    <div
      className={`absolute inset-x-0 top-0 text-center px-4 pointer-events-none ${
        compact ? 'pt-5 sm:pt-6' : 'pt-7 sm:pt-9'
      }`}
    >
      <p
        className={`font-ui-hi font-medium tracking-[0.22em] text-[#881337]/85 mb-1.5 ${
          compact ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'
        }`}
      >
        आशीष · रिया
      </p>

      <h3
        style={{
          filter: 'drop-shadow(0 2px 6px rgba(136, 19, 55, 0.16))',
        }}
        className={`font-brush-calligraphy font-bold leading-[1.22] ${
          compact
            ? 'text-[28px] sm:text-[32px]'
            : 'text-[34px] sm:text-[42px]'
        }`}
      >
        <span className="bg-gradient-to-r from-[#7F1D1D] via-[#BE123C] to-[#9D174D] bg-clip-text text-transparent">
          ढाई अक्षर
        </span>
        <br />
        <span className="bg-gradient-to-r from-[#9D174D] via-[#D9467A] to-[#881337] bg-clip-text text-transparent">
          प्यार के
        </span>
      </h3>

      {/* Calligraphic Brush Flourish Under Title */}
      <svg
        viewBox="0 0 220 18"
        className={`${compact ? 'w-28 sm:w-36' : 'w-36 sm:w-44'} h-4 mx-auto mt-1 overflow-visible`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="dhaiBrushGradCover" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9D174D" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#BE123C" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#B45309" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        <path
          d="M12 10.5C58 4 134 3.5 208 9C152 12 88 13.5 28 14"
          stroke="url(#dhaiBrushGradCover)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </div>

    {/* Crisp Subtle Bottom Edition Imprint */}
    <div
      className={`absolute inset-x-0 bottom-0 text-center px-4 pointer-events-none ${
        compact ? 'pb-3' : 'pb-4 sm:pb-5'
      }`}
    >
      <p
        style={{ textShadow: '0 1px 6px rgba(18, 2, 7, 0.92)' }}
        className="font-ui-hi text-[10px] sm:text-[11px] tracking-[0.16em] text-[#FCEBD2]/95"
      >
        भाग १ एवं भाग २ · मौर्या साहब
      </p>
    </div>
  </div>
);

interface BookPageSheetProps {
  page: BookPage;
  totalPages: number;
  compact?: boolean;
  onJumpToPage?: (pageNum: number) => void;
  onCloseToShelf?: () => void;
}

export const BookPageSheet: React.FC<BookPageSheetProps> = ({
  page,
  totalPages,
  compact = false,
  onJumpToPage,
  onCloseToShelf,
}) => {
  const renderIllustration = (
    src: string,
    caption: string | undefined,
    variant: 'top' | 'bottom' | 'center' | 'right' | 'left'
  ) => {
    const frameBase =
      'rounded-[4px] overflow-hidden border border-[#C9B387]/80 bg-[#EDE0BF] shadow-[0_3px_10px_-4px_rgba(74,48,22,0.28)] p-[2.5px]';

    if (variant === 'right') {
      return (
        <figure className="float-right w-[46%] ml-3 mb-1.5 mt-0.5">
          <div className={frameBase}>
            <img
              src={src}
              alt={caption ?? page.chapterTitle ?? 'Story scene painting'}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full aspect-[4/5] object-cover object-center rounded-[2px] sepia-[0.08] contrast-[1.02]"
            />
          </div>
          {caption && (
            <figcaption className="mt-1 text-[8.5px] leading-tight text-[#6C543A] font-ui-hi text-center line-clamp-2">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    if (variant === 'left') {
      return (
        <figure className="float-left w-[46%] mr-3 mb-1.5 mt-0.5">
          <div className={frameBase}>
            <img
              src={src}
              alt={caption ?? page.chapterTitle ?? 'Story scene painting'}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full aspect-[4/5] object-cover object-center rounded-[2px] sepia-[0.08] contrast-[1.02]"
            />
          </div>
          {caption && (
            <figcaption className="mt-1 text-[8.5px] leading-tight text-[#6C543A] font-ui-hi text-center line-clamp-2">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    if (variant === 'center') {
      return (
        <figure className="my-2.5 mx-auto w-[84%]">
          <div className={frameBase}>
            <img
              src={src}
              alt={caption ?? page.chapterTitle ?? 'Story scene painting'}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full aspect-[16/10] object-cover object-center rounded-[2px] sepia-[0.07] contrast-[1.02]"
            />
          </div>
          {caption && (
            <figcaption className="mt-1 text-[8.5px] leading-tight text-[#6C543A] font-ui-hi text-center">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    if (variant === 'bottom') {
      return (
        <figure className="mt-auto pt-2.5 w-full">
          <div className={frameBase}>
            <img
              src={src}
              alt={caption ?? page.chapterTitle ?? 'Story scene painting'}
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-full aspect-[16/9] object-cover object-center rounded-[2px] sepia-[0.08] contrast-[1.02]"
            />
          </div>
          {caption && (
            <figcaption className="mt-1 text-[8.5px] leading-tight text-[#6C543A] font-ui-hi text-center">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }

    return (
      <figure className="mb-2.5 w-full">
        <div className={frameBase}>
          <img
            src={src}
            alt={caption ?? page.chapterTitle ?? 'Story scene painting'}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full aspect-[16/9] object-cover object-center rounded-[2px] sepia-[0.07] contrast-[1.02]"
          />
        </div>
        {caption && (
          <figcaption className="mt-1 text-[8.5px] leading-tight text-[#6C543A] font-ui-hi text-center">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  };

  const bodyTextClass = compact
    ? 'font-prose-hi text-[11px] sm:text-[11.5px] leading-[1.64] text-[#2B1F14] text-justify'
    : 'font-prose-hi text-[12.5px] sm:text-[13.5px] leading-[1.76] text-[#2B1F14] text-justify';

  return (
    <div
      className={`vintage-book-page relative w-full h-full flex flex-col select-none text-[#2B1F14] overflow-hidden rounded-[5px] ${
        compact ? 'px-4 py-4 sm:px-5 sm:py-5' : 'px-6 py-5 sm:px-7 sm:py-6'
      }`}
    >
      {/* Subtle Left Spine Crease */}
      <div
        className="book-spine-shadow-right pointer-events-none absolute inset-y-0 left-0 w-10 z-10"
        aria-hidden="true"
      />

      {/* Fine Vintage Margin Border */}
      <div
        className="pointer-events-none absolute inset-[8px] border border-[#C8B288]/32 rounded-[2px]"
        aria-hidden="true"
      />

      {/* Running Header */}
      {page.kind !== 'title' && page.kind !== 'back-leaf' && (
        <div className="relative z-20 flex items-center justify-between text-[9px] sm:text-[10px] font-ui-hi text-[#7A6145] pb-1.5 mb-2 border-b border-[#CBB489]/45 shrink-0">
          <span className="truncate">ढाई अक्षर प्यार के</span>
          <span className="truncate ml-2">
            {page.chapterLabel ?? page.partLabel ?? 'मौर्या साहब'}
          </span>
        </div>
      )}

      {/* Main Page Content */}
      <div className="relative z-20 flex-1 min-h-0 overflow-y-auto book-page-scroll">
        {page.kind === 'title' && (
          <div className="h-full flex flex-col items-center justify-between text-center py-4">
            <p className="text-[9.5px] font-ui-hi tracking-[0.18em] text-[#7C1D28]">
              शब्दसंध्या विशेष उपन्यास संस्करण
            </p>

            <div className="space-y-3">
              <h2 className="font-brush-calligraphy font-bold text-3xl sm:text-4xl text-[#7C1D28] leading-snug">
                ढाई अक्षर
                <br />
                प्यार के
              </h2>
              <div className="mx-auto w-16 h-px bg-[#B79868]" />
              <p className="font-prose-hi text-sm sm:text-base text-[#4B3624]">
                {page.partLabel}
              </p>
              {page.imageUrl && (
                <div className="mx-auto w-20 h-20 pt-1">
                  <img
                    src={page.imageUrl}
                    alt="Dried rose emblem"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain mix-blend-multiply opacity-85"
                  />
                </div>
              )}
            </div>

            <div className="space-y-0.5">
              <p className="font-display-hi text-sm sm:text-base text-[#2B1F14]">
                आशीष (मौर्या साहब)
              </p>
              <p className="text-[10px] font-ui-hi text-[#7A6145]">
                भाग १ एवं भाग २ · {totalPages} पृष्ठ
              </p>
            </div>
          </div>
        )}

        {page.kind === 'dedication' && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3.5 px-1">
            <h2 className="font-display-hi text-xl sm:text-2xl text-[#7C1D28]">
              {page.chapterTitle}
            </h2>
            <div className="w-10 h-px bg-[#B79868]" />
            <div
              className={`space-y-2.5 font-prose-hi italic text-[#3B2A1C] max-w-[260px] ${
                compact ? 'text-[12px] leading-[1.7]' : 'text-[13.5px] leading-[1.85]'
              }`}
            >
              {page.paragraphs?.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {page.imageUrl && (
              <figure className="w-[70%] mt-1">
                <div className="rounded-[4px] overflow-hidden border border-[#C9B387]/80 p-[2.5px] bg-[#EDE0BF]">
                  <img
                    src={page.imageUrl}
                    alt={page.imageCaption ?? 'Dedication illustration'}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full aspect-[4/3] object-cover rounded-[2px] sepia-[0.1]"
                  />
                </div>
              </figure>
            )}
          </div>
        )}

        {page.kind === 'toc' && (
          <div className="space-y-2 py-0.5">
            <div className="text-center pb-1.5 border-b border-[#CBB489]/60">
              <h2 className="font-display-hi text-lg sm:text-2xl text-[#3B121B]">
                {page.chapterTitle}
              </h2>
            </div>

            {([1, 2] as const).map((partNum) => {
              const items = (page.tocEntries ?? []).filter((e) => e.part === partNum);
              if (items.length === 0) return null;
              return (
                <div key={partNum} className="space-y-1">
                  <p className="text-[10px] font-ui-hi font-semibold text-[#7C1D28] pt-0.5">
                    {partNum === 1 ? 'भाग १ — अनकहा सिलसिला' : 'भाग २ — नीले पेन से मौन विराम तक'}
                  </p>
                  <ul className="space-y-0.5">
                    {items.map((entry) => (
                      <li key={`${entry.part}-${entry.chapterLabel}-${entry.pageNumber}`}>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onJumpToPage?.(entry.pageNumber);
                          }}
                          className="w-full flex items-baseline justify-between gap-2 text-left py-0.5 border-b border-dotted border-[#C9B387]/65 hover:text-[#7C1D28] transition-colors"
                        >
                          <span
                            className={`font-prose-hi leading-snug truncate ${
                              compact ? 'text-[10px]' : 'text-[11.5px]'
                            }`}
                          >
                            <span className="text-[#7A6145] mr-1">{entry.chapterLabel}:</span>
                            {entry.title}
                          </span>
                          <span className="text-[9.5px] font-ui-hi tabular-nums text-[#6C543A] shrink-0">
                            {entry.pageNumber}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}

        {page.kind === 'part-opener' && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-1">
            <p className="text-[10px] font-ui-hi tracking-[0.2em] text-[#7C1D28]">
              {page.partLabel}
            </p>
            <h2 className="font-display-hi text-2xl sm:text-3xl text-[#2B1F14] leading-snug text-balance">
              {page.chapterTitle}
            </h2>
            <div className="w-12 h-px bg-[#B79868]" />
            {page.sceneSetting && (
              <p className="font-prose-hi text-[11px] sm:text-xs text-[#6C543A] italic">
                {page.sceneSetting}
              </p>
            )}
            {page.imageUrl && (
              <figure className="w-[82%] mt-1.5">
                <div className="rounded-[4px] overflow-hidden border border-[#C9B387]/80 p-1 bg-[#EDE0BF] shadow-sm">
                  <img
                    src={page.imageUrl}
                    alt={page.imageCaption ?? page.chapterTitle ?? 'Part illustration'}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full aspect-[4/3] object-cover rounded-[2px] sepia-[0.08]"
                  />
                </div>
              </figure>
            )}
          </div>
        )}

        {page.kind === 'story' && (
          <div className="flex flex-col h-full">
            {page.isChapterStart && page.chapterTitle && (
              <header className="mb-2 text-center shrink-0">
                <p className="text-[9.5px] font-ui-hi tracking-[0.14em] text-[#7C1D28]">
                  {page.chapterLabel}
                </p>
                <h2
                  className={`font-display-hi leading-snug text-[#2B1F14] mt-0.5 text-balance ${
                    compact ? 'text-[14px]' : 'text-[17px]'
                  }`}
                >
                  {page.chapterTitle}
                </h2>
              </header>
            )}

            {page.imagePlacement === 'top' && page.imageUrl && (
              <>
                {renderIllustration(page.imageUrl, page.imageCaption, 'top')}
                <div className={`space-y-2 ${bodyTextClass}`}>
                  {page.paragraphs?.map((para, idx) => (
                    <p
                      key={idx}
                      className={page.isChapterStart && idx === 0 ? 'book-dropcap' : 'indent-3'}
                    >
                      {para}
                    </p>
                  ))}
                </div>
              </>
            )}

            {(page.imagePlacement === 'right' || page.imagePlacement === 'left') &&
              page.imageUrl && (
                <div className={`${bodyTextClass} clearfix`}>
                  {renderIllustration(page.imageUrl, page.imageCaption, page.imagePlacement)}
                  <div className="space-y-2">
                    {page.paragraphs?.map((para, idx) => (
                      <p
                        key={idx}
                        className={page.isChapterStart && idx === 0 ? 'book-dropcap' : 'indent-3'}
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                </div>
              )}

            {page.imagePlacement === 'center' && page.imageUrl && (
              <div className={`space-y-2 ${bodyTextClass}`}>
                {page.paragraphs && page.paragraphs.length > 1 ? (
                  <>
                    <p className={page.isChapterStart ? 'book-dropcap' : 'indent-3'}>
                      {page.paragraphs[0]}
                    </p>
                    {renderIllustration(page.imageUrl, page.imageCaption, 'center')}
                    {page.paragraphs.slice(1).map((para, idx) => (
                      <p key={idx} className="indent-3">
                        {para}
                      </p>
                    ))}
                  </>
                ) : (
                  <>
                    {renderIllustration(page.imageUrl, page.imageCaption, 'center')}
                    {page.paragraphs?.map((para, idx) => (
                      <p
                        key={idx}
                        className={page.isChapterStart && idx === 0 ? 'book-dropcap' : 'indent-3'}
                      >
                        {para}
                      </p>
                    ))}
                  </>
                )}
              </div>
            )}

            {page.imagePlacement === 'bottom' && page.imageUrl && (
              <div className="flex flex-col flex-1 justify-between">
                <div className={`space-y-2 ${bodyTextClass}`}>
                  {page.paragraphs?.map((para, idx) => (
                    <p
                      key={idx}
                      className={page.isChapterStart && idx === 0 ? 'book-dropcap' : 'indent-3'}
                    >
                      {para}
                    </p>
                  ))}
                </div>
                {renderIllustration(page.imageUrl, page.imageCaption, 'bottom')}
              </div>
            )}
          </div>
        )}

        {page.kind === 'epilogue-plate' && (
          <div className="h-full flex flex-col justify-between gap-2.5 py-0.5">
            <header className="text-center">
              <p className="text-[9.5px] font-ui-hi tracking-[0.16em] text-[#7C1D28]">
                {page.partLabel}
              </p>
              <h2 className="font-display-hi text-xl sm:text-2xl text-[#2B1F14] mt-0.5">
                {page.chapterTitle}
              </h2>
            </header>

            {page.imageUrl && renderIllustration(page.imageUrl, page.imageCaption, 'center')}

            <div className={`space-y-2 ${bodyTextClass}`}>
              {page.paragraphs?.map((p, i) => (
                <p key={i} className={i === 0 ? 'book-dropcap' : 'indent-3'}>
                  {p}
                </p>
              ))}
            </div>
          </div>
        )}

        {page.kind === 'closing-poem' && (
          <div className="space-y-2.5 py-0.5">
            <header className="text-center">
              <h2 className="font-display-hi text-lg sm:text-xl text-[#3B121B]">
                {page.poemTitle}
              </h2>
              {page.poemAuthor && (
                <p className="text-[10px] font-ui-hi text-[#7C1D28] mt-0.5">
                  — {page.poemAuthor}
                </p>
              )}
            </header>

            {page.imageUrl && (
              <div className="rounded-[4px] overflow-hidden border border-[#C9B387]/80 p-[2.5px] bg-[#EDE0BF] w-[88%] mx-auto">
                <img
                  src={page.imageUrl}
                  alt={page.imageCaption ?? page.poemTitle ?? 'Closing poem scene'}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full aspect-[16/9] object-cover rounded-[2px] sepia-[0.06]"
                />
              </div>
            )}

            <div
              className={`font-prose-hi text-[#2B1F14] text-center space-y-0.5 ${
                compact ? 'text-[10px] leading-[1.52]' : 'text-[11.5px] leading-[1.64]'
              }`}
            >
              {page.poemLines?.map((line, i) => (
                <p key={i} className={i % 2 === 1 ? 'pb-1' : ''}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        )}

        {page.kind === 'back-leaf' && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-4 px-2">
            <img
              src={DHAI_AKSHAR_DRIED_ROSE_URL}
              alt="Dried rose"
              referrerPolicy="no-referrer"
              draggable={false}
              className="w-20 h-20 object-contain mix-blend-multiply opacity-85"
            />
            <h2 className="font-display-hi text-2xl sm:text-3xl text-[#3B121B]">
              {page.chapterTitle}
            </h2>
            <div className="w-14 h-px bg-[#B79868]" />
            {page.paragraphs?.map((p, i) => (
              <p
                key={i}
                className="font-prose-hi text-[12.5px] sm:text-[13.5px] italic leading-[1.78] text-[#4B3624] max-w-[240px]"
              >
                {p}
              </p>
            ))}
            {onCloseToShelf && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseToShelf();
                }}
                className="mt-1 px-4 py-2 rounded-lg bg-[#3B121B] hover:bg-[#521A26] text-[#FCEBD2] text-xs font-ui-hi font-medium transition-colors"
              >
                मुखपृष्ठ पर लौटें
              </button>
            )}
          </div>
        )}
      </div>

      {/* Footer Page Number */}
      {page.kind !== 'title' && page.kind !== 'back-leaf' && (
        <div className="relative z-20 pt-1.5 mt-1.5 border-t border-[#CBB489]/35 flex items-center justify-center text-[10px] font-ui-hi text-[#7A6145] tabular-nums shrink-0">
          <span>{page.pageNumber}</span>
        </div>
      )}
    </div>
  );
};

interface Pt {
  x: number;
  y: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Clips a convex polygon against half-plane (p - m) · n >= 0 (keepPositive=true)
 * or (p - m) · n <= 0 (keepPositive=false).
 */
function clipPolygonHalfPlane(
  poly: Pt[],
  m: Pt,
  n: Pt,
  keepPositive: boolean
): Pt[] {
  if (poly.length === 0) return [];
  const sign = keepPositive ? 1 : -1;
  const dist = (p: Pt) => ((p.x - m.x) * n.x + (p.y - m.y) * n.y) * sign;

  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const dc = dist(cur);
    const dp = dist(prev);
    const curIn = dc >= -1e-4;
    const prevIn = dp >= -1e-4;

    if (curIn !== prevIn) {
      const denom = dp - dc;
      const t = Math.abs(denom) > 1e-6 ? dp / denom : 0;
      out.push({
        x: prev.x + (cur.x - prev.x) * t,
        y: prev.y + (cur.y - prev.y) * t,
      });
    }
    if (curIn) {
      out.push(cur);
    }
  }
  return out;
}

function polyToClipPath(pts: Pt[], w: number, h: number): string {
  if (pts.length < 3 || w <= 0 || h <= 0) {
    return 'polygon(0% 0%, 0% 0%, 0% 0%)';
  }
  return `polygon(${pts
    .map(
      (p) =>
        `${((p.x / w) * 100).toFixed(3)}% ${((p.y / h) * 100).toFixed(3)}%`
    )
    .join(', ')})`;
}

/**
 * Computes exact flexible paper fold geometry from right-edge anchor A=(W, anchorY)
 * dragged to target point F=(fx, fy) inside a spine-bound book page [0, W] x [0, H].
 */
function computeFoldGeometry(
  w: number,
  h: number,
  anchorY: number,
  rawFx: number,
  rawFy: number
) {
  const ay = clamp(anchorY, 0, h);
  let fx = rawFx;
  let fy = clamp(rawFy, -0.35 * h, 1.35 * h);

  // Exact bound-spine inextensibility constraints around TL=(0,0) and BL=(0,H)
  const maxTopDist = Math.hypot(w, ay);
  const maxBotDist = Math.hypot(w, h - ay);

  const dTop = Math.hypot(fx, fy);
  if (dTop > maxTopDist && dTop > 0.001) {
    fx = (fx / dTop) * maxTopDist;
    fy = (fy / dTop) * maxTopDist;
  }
  const dBot = Math.hypot(fx, fy - h);
  if (dBot > maxBotDist && dBot > 0.001) {
    fx = (fx / dBot) * maxBotDist;
    fy = h + ((fy - h) / dBot) * maxBotDist;
  }

  // Keep slight peel epsilon so crease stays well-defined
  fx = clamp(fx, -w, w - 1.5);

  const ax = w;
  const vx = fx - ax;
  const vy = fy - ay;
  const dist = Math.hypot(vx, vy);

  if (dist < 1.5) {
    return null;
  }

  // Unit normal pointing from A toward F (flat side has (P - M) · n >= 0)
  const nx = vx / dist;
  const ny = vy / dist;
  const m: Pt = { x: (ax + fx) / 2, y: (ay + fy) / 2 };

  const rect: Pt[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  const flatPoly = clipPolygonHalfPlane(rect, m, { x: nx, y: ny }, true);
  const peeledPoly = clipPolygonHalfPlane(rect, m, { x: nx, y: ny }, false);

  // Exact 2D reflection matrix across crease line (M, n)
  const a = 1 - 2 * nx * nx;
  const b = -2 * nx * ny;
  const c = -2 * nx * ny;
  const d = 1 - 2 * ny * ny;
  const k = 2 * (m.x * nx + m.y * ny);
  const tx = k * nx;
  const ty = k * ny;

  // Overall horizontal fold progress: 0 = flat closed, 0.5 = mid-spine, 1 = fully turned left
  const progress = clamp((w - fx) / (2 * w), 0, 1);

  return {
    m,
    nx,
    ny,
    dist,
    fx,
    fy,
    ay,
    progress,
    flatPoly,
    peeledPoly,
    flatClip: polyToClipPath(flatPoly, w, h),
    peeledClip: polyToClipPath(peeledPoly, w, h),
    reflectMatrix: `matrix(${a.toFixed(5)}, ${b.toFixed(5)}, ${c.toFixed(5)}, ${d.toFixed(5)}, ${tx.toFixed(2)}, ${ty.toFixed(2)})`,
  };
}

interface ActiveFold {
  direction: 'next' | 'prev';
  anchorY: number;
  fx: number;
  fy: number;
}

interface InteractiveFoldBookProps {
  pages: BookPage[];
  /** 0 = Cover page, 1..pages.length = content pages */
  currentIndex: number;
  onIndexChange: (nextIndex: number) => void;
  compact?: boolean;
  onJumpToPage?: (pageNumber: number) => void;
  onReturnToCover?: () => void;
  className?: string;
}

/**
 * Single-stack portrait novel (aspect 3:4) with TRUE arbitrary-angle
 * flexible paper-curl physics. Grab any corner, edge, or middle point
 * and peel diagonally, vertically, or horizontally as far as you want.
 * Pages curl cleanly leftward and tuck underneath so the book aspect
 * ratio and reading screen area never shrink.
 */
export const InteractiveFoldBook: React.FC<InteractiveFoldBookProps> = ({
  pages,
  currentIndex,
  onIndexChange,
  compact = false,
  onJumpToPage,
  onReturnToCover,
  className = '',
}) => {
  const totalPages = pages.length;
  const maxIndex = totalPages; // 0 = Cover, 1..totalPages = Pages
  const uid = React.useId().replace(/:/g, '');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const latestFoldRef = useRef<ActiveFold | null>(null);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastTime: number;
    velocityX: number;
    width: number;
    height: number;
    anchorY: number;
    moved: boolean;
    direction: 'next' | 'prev' | null;
  } | null>(null);

  const [size, setSize] = useState<{ w: number; h: number }>({ w: 320, h: 427 });
  const [activeFold, setActiveFold] = useState<ActiveFold | null>(null);

  useEffect(() => {
    latestFoldRef.current = activeFold;
  }, [activeFold]);

  // Keep accurate pixel dimensions for exact geometric reflection & SVG gradients
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        setSize({ w: r.width, h: r.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stopAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopAnimation();
  }, [stopAnimation]);

  const animateFold = useCallback(
    (
      direction: 'next' | 'prev',
      anchorY: number,
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
      durationMs: number,
      commitNextIndex: number | null
    ) => {
      stopAnimation();
      const startTime = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        // Smooth supple paper settle curve
        const eased = 1 - Math.pow(1 - t, 3);
        const nextFold: ActiveFold = {
          direction,
          anchorY,
          fx: fromX + (toX - fromX) * eased,
          fy: fromY + (toY - fromY) * eased,
        };
        latestFoldRef.current = nextFold;
        setActiveFold(nextFold);

        if (t < 1) {
          animFrameRef.current = window.requestAnimationFrame(tick);
        } else {
          animFrameRef.current = null;
          latestFoldRef.current = null;
          setActiveFold(null);
          if (commitNextIndex !== null) {
            onIndexChange(commitNextIndex);
          }
        }
      };

      animFrameRef.current = window.requestAnimationFrame(tick);
    },
    [onIndexChange, stopAnimation]
  );

  const triggerStep = useCallback(
    (direction: 'next' | 'prev', tapRelY = 0.78) => {
      if (animFrameRef.current !== null) return;
      const w = size.w || 320;
      const h = size.h || 427;
      const anchorY = clamp(tapRelY * h, 0, h);
      // Graceful slight diagonal arc on button/tap turn
      const arcBiasY = anchorY < h * 0.45 ? h * 0.16 : -h * 0.18;

      if (direction === 'next' && currentIndex < maxIndex) {
        animateFold(
          'next',
          anchorY,
          w - 4,
          anchorY + arcBiasY * 0.15,
          -w,
          clamp(anchorY + arcBiasY, 0, h),
          520,
          Math.min(maxIndex, currentIndex + 1)
        );
      } else if (direction === 'prev' && currentIndex > 0) {
        animateFold(
          'prev',
          anchorY,
          -w,
          clamp(anchorY + arcBiasY * 0.5, 0, h),
          w - 1.5,
          anchorY,
          500,
          Math.max(0, currentIndex - 1)
        );
      }
    },
    [animateFold, currentIndex, maxIndex, size.h, size.w]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (animFrameRef.current !== null) return;

    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const now = performance.now();

    setSize({ w: rect.width, h: rect.height });
    dragRef.current = {
      pointerId: e.pointerId,
      startX: sx,
      startY: sy,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastTime: now,
      velocityX: 0,
      width: rect.width,
      height: rect.height,
      anchorY: clamp(sy, 0, rect.height),
      moved: false,
      direction: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(4, now - drag.lastTime);
    drag.velocityX = (e.clientX - drag.lastClientX) / dt;
    drag.lastClientX = e.clientX;
    drag.lastTime = now;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    const dist = Math.hypot(dx, dy);

    if (!drag.moved && dist < 5) return;
    drag.moved = true;

    const { width: w, height: h, startX, anchorY } = drag;

    // Pick initial fold direction based on horizontal intent (or diagonal corner peel!)
    if (!drag.direction) {
      if (dx < -3 || (startX > w * 0.62 && dx <= 3 && Math.abs(dy) > 5)) {
        if (currentIndex < maxIndex) {
          drag.direction = 'next';
        }
      } else if (dx > 3) {
        if (currentIndex > 0) {
          drag.direction = 'prev';
        }
      }
    }

    if (!drag.direction) return;

    const cx = startX + dx;
    const cy = anchorY + dy;

    if (drag.direction === 'next') {
      // Allow grabbing ANYWHERE on the sheet and pulling at ANY angle!
      // When grabbing close to right edge/corners, corner tracks finger 1:1.
      const grip = clamp((startX / w - 0.62) / 0.36, 0, 1);
      const reachBoost = 1 + Math.max(0, 1 - startX / w) * 0.72;
      const fx = (w + dx * reachBoost) * (1 - grip) + cx * grip;
      const fy = (anchorY + dy * reachBoost) * (1 - grip) + cy * grip;

      const nextFold: ActiveFold = {
        direction: 'next',
        anchorY,
        fx,
        fy,
      };
      latestFoldRef.current = nextFold;
      setActiveFold(nextFold);
    } else {
      // Pulling previous page back smoothly from tucked-left at the user's exact angle
      const fx = -w + dx * 1.48;
      const fy = anchorY + dy;

      const nextFold: ActiveFold = {
        direction: 'prev',
        anchorY,
        fx,
        fy,
      };
      latestFoldRef.current = nextFold;
      setActiveFold(nextFold);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const { width: w, height: h, startX, startY, moved, direction, velocityX } = drag;

    // Quick tap turns page gracefully from the tapped Y height
    if (!moved) {
      const relX = startX / Math.max(1, w);
      const relY = startY / Math.max(1, h);
      if (relX < 0.34 && currentIndex > 0) {
        triggerStep('prev', relY);
      } else if (currentIndex < maxIndex) {
        triggerStep('next', relY);
      }
      return;
    }

    const currentFold = latestFoldRef.current;
    if (!direction || !currentFold) {
      setActiveFold(null);
      return;
    }

    const geom = computeFoldGeometry(
      w,
      h,
      currentFold.anchorY,
      currentFold.fx,
      currentFold.fy
    );

    if (!geom) {
      setActiveFold(null);
      return;
    }

    if (direction === 'next') {
      const shouldTurn =
        geom.progress >= 0.28 || (velocityX < -0.35 && geom.progress > 0.06);
      if (shouldTurn) {
        animateFold(
          'next',
          currentFold.anchorY,
          geom.fx,
          geom.fy,
          -w,
          clamp(geom.fy, 0, h),
          Math.max(220, (1 - geom.progress) * 460),
          Math.min(maxIndex, currentIndex + 1)
        );
      } else {
        animateFold(
          'next',
          currentFold.anchorY,
          geom.fx,
          geom.fy,
          w - 1.5,
          currentFold.anchorY,
          Math.max(190, geom.progress * 420),
          null
        );
      }
    } else {
      const shouldReturn =
        geom.progress <= 0.72 || (velocityX > 0.35 && geom.progress < 0.94);
      if (shouldReturn) {
        animateFold(
          'prev',
          currentFold.anchorY,
          geom.fx,
          geom.fy,
          w - 1.5,
          currentFold.anchorY,
          Math.max(220, geom.progress * 440),
          Math.max(0, currentIndex - 1)
        );
      } else {
        animateFold(
          'prev',
          currentFold.anchorY,
          geom.fx,
          geom.fy,
          -w,
          clamp(geom.fy, 0, h),
          Math.max(190, (1 - geom.progress) * 380),
          null
        );
      }
    }
  };

  const renderSlot = (slotIdx: number) => {
    if (slotIdx <= 0) {
      return <BookCoverArt compact={compact} className="w-full h-full" />;
    }
    const page = pages[slotIdx - 1];
    if (!page) {
      return <BookCoverArt compact={compact} className="w-full h-full" />;
    }
    return (
      <BookPageSheet
        page={page}
        totalPages={totalPages}
        compact={compact}
        onJumpToPage={onJumpToPage}
        onCloseToShelf={onReturnToCover ?? (() => onIndexChange(0))}
      />
    );
  };

  const renderBacksidePaper = (slotIdx: number) => {
    const isCoverBack = slotIdx <= 0;
    return (
      <div
        className={`relative w-full h-full overflow-hidden rounded-[5px] ${
          isCoverBack
            ? 'bg-gradient-to-br from-[#F7EFE6] via-[#EFE0D4] to-[#E6D1C2]'
            : 'bg-gradient-to-br from-[#F6ECD2] via-[#EFE1BE] to-[#E5D2A7]'
        }`}
      >
        {/* Realistic Mirrored Ink Bleed-Through on Thin Vintage Novel Paper */}
        {!isCoverBack && (
          <div
            className="w-full h-full opacity-[0.14] saturate-[0.35] blur-[0.35px]"
            aria-hidden="true"
          >
            {renderSlot(slotIdx)}
          </div>
        )}

        {/* Delicate Inner Frame on Hardcover Endpaper */}
        {isCoverBack && (
          <div
            className="pointer-events-none absolute inset-3 border border-[#9D174D]/20 rounded-[3px] flex items-center justify-center"
            aria-hidden="true"
          >
            <p className="font-display-hi text-lg text-[#881337]/30 tracking-wider">
              ढाई अक्षर प्यार के
            </p>
          </div>
        )}
      </div>
    );
  };

  // Compute exact real-time fold geometry if dragging or animating
  const geom = activeFold
    ? computeFoldGeometry(
        size.w,
        size.h,
        activeFold.anchorY,
        activeFold.fx,
        activeFold.fy
      )
    : null;

  const isTurningNext = activeFold?.direction === 'next' && geom !== null;
  const isTurningPrev = activeFold?.direction === 'prev' && geom !== null;

  // Which page is peeling (top sheet with crease) vs resting underneath (revealed sheet)
  const peelingSlotIndex = isTurningPrev ? Math.max(0, currentIndex - 1) : currentIndex;
  const revealedSlotIndex = isTurningNext
    ? Math.min(maxIndex, currentIndex + 1)
    : currentIndex;

  // Smoothly tuck the completely turned sheet downward & fade behind resting full-size book
  const foldProgress = geom?.progress ?? 0;
  const tuckT = foldProgress > 0.56 ? (foldProgress - 0.56) / 0.44 : 0;
  const flapTuckX = -Math.pow(tuckT, 1.35) * 18;
  const flapTuckY = Math.pow(tuckT, 1.45) * 26;
  const flapOpacity = tuckT > 0 ? clamp(1 - Math.pow(tuckT, 1.25), 0, 1) : 1;
  const flapZIndex = tuckT > 0.42 ? 5 : 30;

  // Dynamic stacked aged paper edge thickness proportional to remaining pages
  const remainingRatio = Math.max(
    0.15,
    (maxIndex - currentIndex) / Math.max(1, maxIndex)
  );
  const stackWidthPx = Math.max(3, Math.round(remainingRatio * (compact ? 10 : 13)));

  // Exact crease-aligned SVG shadow coordinates
  const underShadowLen = Math.min(size.w * 0.34, 96);
  const castShadowLen = Math.min(size.w * 0.16, 48);
  const flapShadeLen = Math.min(size.w * 0.55, 160);
  const shadowStrength = geom
    ? clamp(Math.sin(clamp(geom.progress, 0, 1) * Math.PI) * 1.15, 0.25, 1)
    : 0;

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
        className="relative aspect-[3/4] w-full cursor-grab active:cursor-grabbing select-none"
      >
        {/* Warm Soft Shelf Shadow Under the Book */}
        <div
          className="pointer-events-none absolute -bottom-5 left-4 right-2 h-8 rounded-full bg-[#2A0E15]/30 blur-xl"
          aria-hidden="true"
        />

        {/* Realistic Right Stacked Aged Paper Block */}
        <div
          aria-hidden="true"
          style={{
            right: `-${stackWidthPx}px`,
            width: `${stackWidthPx}px`,
            background:
              'repeating-linear-gradient(to right, #f6ecd2 0px, #f6ecd2 1.5px, #c9b489 1.5px, #c9b489 3px)',
          }}
          className="pointer-events-none absolute top-1.5 bottom-1.5 rounded-r-[3px] border-y border-r border-[#B89F72]/70 shadow-sm"
        />

        {/* Subtle Bottom Stacked Paper Thickness */}
        <div
          aria-hidden="true"
          style={{
            background:
              'repeating-linear-gradient(to bottom, #f2e5c5 0px, #f2e5c5 1.2px, #c9b489 1.2px, #c9b489 2.4px)',
          }}
          className="pointer-events-none absolute -bottom-[5px] left-1 right-0 h-[5px] rounded-b-[3px] border-x border-b border-[#B89F72]/60"
        />

        {/* Subtle Dark Burgundy Hardcover Back Board */}
        <div
          className="pointer-events-none absolute -inset-[3px] rounded-[7px] bg-[#3B121B] shadow-[0_22px_48px_-16px_rgba(44,9,18,0.58)]"
          aria-hidden="true"
        />

        {/* Full-Size Aspect 3:4 Book Stage (Zero Shrink!) */}
        <div className="relative w-full h-full rounded-[5px] overflow-visible bg-[#EFE1BF]">
          {/* LAYER 1: Base Revealed Page Underneath (Always 100% Full Size!) */}
          <div className="relative w-full h-full rounded-[5px] overflow-hidden z-10">
            {renderSlot(revealedSlotIndex)}

            {/* Dynamic Crease Shadow Cast Underneath on the Revealed Page */}
            {geom && (isTurningNext || isTurningPrev) && (
              <svg
                viewBox={`0 0 ${size.w} ${size.h}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full z-20"
                style={{ opacity: shadowStrength }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={`under-shadow-${uid}`}
                    gradientUnits="userSpaceOnUse"
                    x1={geom.m.x}
                    y1={geom.m.y}
                    x2={geom.m.x - geom.nx * underShadowLen}
                    y2={geom.m.y - geom.ny * underShadowLen}
                  >
                    <stop offset="0%" stopColor="rgba(30, 14, 5, 0.46)" />
                    <stop offset="32%" stopColor="rgba(30, 14, 5, 0.18)" />
                    <stop offset="100%" stopColor="rgba(30, 14, 5, 0)" />
                  </linearGradient>
                </defs>
                <rect width={size.w} height={size.h} fill={`url(#under-shadow-${uid})`} />
              </svg>
            )}
          </div>

          {/* LAYER 2: Remaining Flat Portion of the Active Peeling Page */}
          {geom && (isTurningNext || isTurningPrev) && geom.flatPoly.length >= 3 && (
            <div
              className="pointer-events-none absolute inset-0 rounded-[5px] overflow-hidden z-20"
              style={{ clipPath: geom.flatClip }}
            >
              {renderSlot(peelingSlotIndex)}

              {/* Soft Shadow Cast ONTO the Flat Page Right Next to the Raised Curl */}
              <svg
                viewBox={`0 0 ${size.w} ${size.h}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full z-20"
                style={{ opacity: shadowStrength }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={`cast-shadow-${uid}`}
                    gradientUnits="userSpaceOnUse"
                    x1={geom.m.x}
                    y1={geom.m.y}
                    x2={geom.m.x + geom.nx * castShadowLen}
                    y2={geom.m.y + geom.ny * castShadowLen}
                  >
                    <stop offset="0%" stopColor="rgba(32, 16, 6, 0.34)" />
                    <stop offset="45%" stopColor="rgba(32, 16, 6, 0.11)" />
                    <stop offset="100%" stopColor="rgba(32, 16, 6, 0)" />
                  </linearGradient>
                </defs>
                <rect width={size.w} height={size.h} fill={`url(#cast-shadow-${uid})`} />
              </svg>
            </div>
          )}

          {/* Subtle Corner Peel Sheen Hint When Flat Resting */}
          {!geom && currentIndex < maxIndex && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 w-10 h-10 z-20 rounded-br-[5px]"
              style={{
                background:
                  'linear-gradient(135deg, transparent 52%, rgba(92,56,24,0.12) 66%, rgba(255,248,230,0.45) 78%, rgba(226,208,172,0.5) 100%)',
              }}
            />
          )}

          {/* LAYER 3: True Reflected Curled Paper Flap (Follows Pointer at ANY Angle!) */}
          {geom && (isTurningNext || isTurningPrev) && geom.peeledPoly.length >= 3 && (
            <div
              className="pointer-events-none absolute inset-0 overflow-visible"
              style={{
                zIndex: flapZIndex,
                opacity: flapOpacity,
                transform: `translate3d(${flapTuckX.toFixed(1)}px, ${flapTuckY.toFixed(1)}px, 0)`,
                filter: 'drop-shadow(0 8px 18px rgba(32, 14, 6, 0.3))',
              }}
            >
              <div
                className="relative w-full h-full rounded-[5px] overflow-hidden"
                style={{
                  transformOrigin: '0 0',
                  transform: geom.reflectMatrix,
                  clipPath: geom.peeledClip,
                }}
              >
                {renderBacksidePaper(peelingSlotIndex)}

                {/* Cylindrical Paper-Curl Highlight & Inner Crease Depth */}
                <svg
                  viewBox={`0 0 ${size.w} ${size.h}`}
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full z-20"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient
                      id={`flap-curl-${uid}`}
                      gradientUnits="userSpaceOnUse"
                      x1={geom.m.x}
                      y1={geom.m.y}
                      x2={geom.m.x - geom.nx * flapShadeLen}
                      y2={geom.m.y - geom.ny * flapShadeLen}
                    >
                      <stop offset="0%" stopColor="rgba(54, 28, 10, 0.34)" />
                      <stop offset="10%" stopColor="rgba(255, 250, 236, 0.56)" />
                      <stop offset="28%" stopColor="rgba(255, 248, 228, 0.14)" />
                      <stop offset="56%" stopColor="rgba(58, 34, 14, 0.08)" />
                      <stop offset="100%" stopColor="rgba(38, 20, 8, 0.2)" />
                    </linearGradient>
                  </defs>
                  <rect width={size.w} height={size.h} fill={`url(#flap-curl-${uid})`} />
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tiny Quiet Inline Controls Below Book (Hero-friendly & Zero Clutter) */}
      {compact && (
        <div className="mt-4 flex items-center justify-center gap-3 text-[11px] font-ui-hi text-[#57534E]">
          <button
            type="button"
            onClick={() => triggerStep('prev', 0.72)}
            disabled={currentIndex <= 0}
            aria-label="Previous page"
            className="p-1.5 rounded-full bg-[#F5EFE4] hover:bg-[#EAE1D0] border border-[#D4C7B2] text-[#3B121B] disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <span className="tabular-nums min-w-[112px] text-center">
            {currentIndex === 0
              ? 'कवर · कोने से मोड़ें'
              : `पृष्ठ ${currentIndex} / ${totalPages}`}
          </span>

          <button
            type="button"
            onClick={() => triggerStep('next', 0.78)}
            disabled={currentIndex >= maxIndex}
            aria-label="Next page"
            className="p-1.5 rounded-full bg-[#F5EFE4] hover:bg-[#EAE1D0] border border-[#D4C7B2] text-[#3B121B] disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

