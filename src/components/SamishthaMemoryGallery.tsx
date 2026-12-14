import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface MemoryPhoto {
  id: string;
  src: string;
  alt: string;
  objectPosition?: 'object-top' | 'object-center';
}

export const SAMISHTHA_MEMORY_PHOTOS: MemoryPhoto[] = [
  {
    id: 'mem-certificate-portrait',
    src: '/assets/aistudio/10_857abc13.png',
    alt: 'Samishtha photo 1',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-yellow-collage-2',
    src: '/assets/aistudio/Screenshot_from_2026-08-09_18-38-16_719ca1ac.png',
    alt: 'Samishtha photo 2',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-black-floral-mirror-1',
    src: '/assets/aistudio/8_1c5fe759.png',
    alt: 'Samishtha photo 3',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-black-floral-mirror-2',
    src: '/assets/aistudio/2_ee8fcd0f.png',
    alt: 'Samishtha photo 4',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-black-suit-kaali-akhiyon',
    src: '/assets/aistudio/3_fa205a4f.png',
    alt: 'Samishtha photo 5',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-black-sequin-suit',
    src: '/assets/aistudio/7_be90b9af.png',
    alt: 'Samishtha photo 6',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-black-floral-collage',
    src: '/assets/aistudio/Screenshot_from_2026-08-09_18-37-33_d6f49cf4.png',
    alt: 'Samishtha photo 7',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-white-floral-collage',
    src: '/assets/aistudio/Screenshot_from_2026-11-29_12-23-30_7e1f77df.png',
    alt: 'Samishtha photo 8',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-magenta-pendant',
    src: '/assets/aistudio/Screenshot_from_2026-09-08_19-23-14_0e180a29.png',
    alt: 'Samishtha photo 9',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-four-panel-closeup',
    src: '/assets/aistudio/Screenshot_from_2026-11-28_17-13-00_9c19532d.png',
    alt: 'Samishtha photo 10',
    objectPosition: 'object-center',
  },
  {
    id: 'mem-black-tie-collage-1',
    src: '/assets/aistudio/Screenshot_from_2026-11-29_12-22-31_cff8f66c.png',
    alt: 'Samishtha photo 11',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-black-tie-collage-2',
    src: '/assets/aistudio/Screenshot_from_2026-08-16_14-25-34_48711a7d.png',
    alt: 'Samishtha photo 12',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-diwali-lights',
    src: '/assets/aistudio/Screenshot_from_2026-11-28_17-13-14_2bafd3fd.png',
    alt: 'Samishtha photo 13',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-runner-up-trophy',
    src: '/assets/aistudio/Screenshot_from_2026-08-15_16-06-38_0ad4d4e4.png',
    alt: 'Samishtha photo 14',
    objectPosition: 'object-center',
  },
  {
    id: 'mem-flute-peacock-emblem',
    src: '/assets/aistudio/62aa550a-5cc2-49db-8331-94ee2146abd1_73da356e.jpeg',
    alt: 'Samishtha photo 15',
    objectPosition: 'object-center',
  },
  {
    id: 'mem-yellow-floral-mirror',
    src: '/assets/aistudio/4_2e7b99f2.png',
    alt: 'Samishtha photo 16',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-yellow-dupatta',
    src: '/assets/aistudio/1_8e35d53c.png',
    alt: 'Samishtha photo 17',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-yellow-collage-1',
    src: '/assets/aistudio/Screenshot_from_2026-08-19_21-11-06_295271b9.png',
    alt: 'Samishtha photo 18',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-floral-earring-close',
    src: '/assets/aistudio/9_8d1de5c9.png',
    alt: 'Samishtha photo 19',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-snow-river',
    src: '/assets/aistudio/5_59e04d82.png',
    alt: 'Samishtha photo 20',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-holding-snow',
    src: '/assets/aistudio/Screenshot_from_2026-08-19_21-12-57_b583307f.png',
    alt: 'Samishtha photo 21',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-rose-bouquet',
    src: '/assets/aistudio/6_d02c609e.png',
    alt: 'Samishtha photo 22',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-night-bus-1',
    src: '/assets/aistudio/Screenshot_from_2026-10-19_10-29-23_f1cb6018.png',
    alt: 'Samishtha photo 23',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-night-bus-2',
    src: '/assets/aistudio/Screenshot_from_2026-10-19_10-28-03_22736562.png',
    alt: 'Samishtha photo 24',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-purple-tracksuit-group',
    src: '/assets/aistudio/Screenshot_from_2026-11-28_20-19-40_95fc194e.png',
    alt: 'Samishtha photo 25',
    objectPosition: 'object-top',
  },
  {
    id: 'mem-purple-tracksuit-candid',
    src: '/assets/aistudio/Screenshot_from_2026-11-28_20-20-05_fce555da.png',
    alt: 'Samishtha photo 26',
    objectPosition: 'object-center',
  },
];

interface SamishthaMemoryGalleryProps {
  onBack: () => void;
}

export const SamishthaMemoryGallery: React.FC<SamishthaMemoryGalleryProps> = ({
  onBack,
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activePhoto =
    lightboxIndex !== null && SAMISHTHA_MEMORY_PHOTOS[lightboxIndex]
      ? SAMISHTHA_MEMORY_PHOTOS[lightboxIndex]
      : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % SAMISHTHA_MEMORY_PHOTOS.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + SAMISHTHA_MEMORY_PHOTOS.length) %
              SAMISHTHA_MEMORY_PHOTOS.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex]);

  return (
    <div className="space-y-8">
      {/* Top Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFF8FA] hover:bg-[#FCE7ED] text-[#4A192C] border border-[#EBCAD5] text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-[#9D174D]" aria-hidden="true" />
          <span>Samishtha पर लौटें</span>
        </button>

        <span className="text-xs font-ui-hi text-[#7F3F57] tabular-nums">
          {SAMISHTHA_MEMORY_PHOTOS.length} Photos
        </span>
      </div>

      {/* Simple Gallery Header */}
      <div className="pb-3 border-b border-[#EBCAD5]">
        <h1 className="font-brush-calligraphy font-bold text-4xl sm:text-5xl text-[#50142A] leading-tight">
          Gallery
        </h1>
      </div>

      {/* Pure Clean Photo Grid (No Captions / No Descriptions) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
        {SAMISHTHA_MEMORY_PHOTOS.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setLightboxIndex(index)}
            className="group relative aspect-[3/4] w-full rounded-xl overflow-hidden border border-[#EBCAD5] bg-[#FFF8FA] p-1.5 hover:border-[#C87A97] hover:shadow-[0_12px_28px_-14px_rgba(157,23,77,0.28)] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D]"
            aria-label={photo.alt}
          >
            <div className="w-full h-full rounded-lg overflow-hidden bg-[#FCEEF2]">
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${
                  photo.objectPosition ?? 'object-top'
                } group-hover:scale-[1.04] transition-transform duration-500`}
              />
            </div>
          </button>
        ))}
      </div>

      {/* Clean Full-Resolution Lightbox */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#1F0711]/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Gallery photo"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-[#FFF8FA] border border-[#EBCAD5] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3 border-b border-[#EBCAD5] flex items-center justify-between gap-4 bg-[#FDF1F4]">
              <p className="text-xs sm:text-sm font-ui-hi font-medium text-[#50142A] tabular-nums">
                {lightboxIndex + 1} / {SAMISHTHA_MEMORY_PHOTOS.length}
              </p>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="p-2 rounded-lg bg-[#FFF8FA] hover:bg-[#FCE7ED] text-[#50142A] border border-[#EBCAD5] transition-colors shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex-1 min-h-[300px] bg-[#190810] flex items-center justify-center p-3 sm:p-5 overflow-hidden">
              <img
                src={activePhoto.src}
                alt={activePhoto.alt}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] w-auto h-auto object-contain rounded-lg"
              />

              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + SAMISHTHA_MEMORY_PHOTOS.length) %
                      SAMISHTHA_MEMORY_PHOTOS.length
                  )
                }
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#FFF8FA]/90 hover:bg-[#FFF8FA] text-[#50142A] border border-[#EBCAD5] shadow-md transition-colors"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex + 1) % SAMISHTHA_MEMORY_PHOTOS.length
                  )
                }
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-[#FFF8FA]/90 hover:bg-[#FFF8FA] text-[#50142A] border border-[#EBCAD5] shadow-md transition-colors"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
