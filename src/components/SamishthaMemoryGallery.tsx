import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface MemoryPhoto {
  id: string;
  src: string;
  alt: string;
  objectPosition?: 'object-top' | 'object-center';
  enlargeInLightbox?: boolean;
  gridScaleClass?: string;
  gridBgClass?: string;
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
    id: 'mem-blue-top-mirror-selfie',
    src: '/assets/aistudio/image_1c8fa5d5.png',
    alt: 'Samishtha mirror selfie',
    objectPosition: 'object-center',
    enlargeInLightbox: true,
    gridScaleClass: 'scale-[1.08]',
    gridBgClass: 'bg-[#121417]',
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

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

export const SamishthaMemoryGallery: React.FC<SamishthaMemoryGalleryProps> = ({
  onBack,
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(MIN_ZOOM);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingPhoto, setIsDraggingPhoto] = useState<boolean>(false);
  const [isDraggingZoomTrack, setIsDraggingZoomTrack] = useState<boolean>(false);

  const zoomTrackRef = useRef<HTMLDivElement | null>(null);
  const panDragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const activePhoto =
    lightboxIndex !== null && SAMISHTHA_MEMORY_PHOTOS[lightboxIndex]
      ? SAMISHTHA_MEMORY_PHOTOS[lightboxIndex]
      : null;

  const clampZoom = (value: number) =>
    Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));

  const applyZoom = (nextValue: number) => {
    const clamped = clampZoom(nextValue);
    setZoom(clamped);
    if (clamped <= MIN_ZOOM) {
      setPan({ x: 0, y: 0 });
    }
  };

  const resetZoom = () => {
    setZoom(MIN_ZOOM);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    resetZoom();
  }, [lightboxIndex]);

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
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => clampZoom(z + 0.25));
      } else if (e.key === '-' || e.key === '_') {
        setZoom((z) => {
          const next = clampZoom(z - 0.25);
          if (next <= MIN_ZOOM) setPan({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === '0') {
        resetZoom();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex]);

  const updateZoomFromTrackClientY = (clientY: number) => {
    const track = zoomTrackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratioFromBottom = Math.min(
      1,
      Math.max(0, (rect.bottom - clientY) / rect.height)
    );
    applyZoom(MIN_ZOOM + ratioFromBottom * (MAX_ZOOM - MIN_ZOOM));
  };

  const handleZoomTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingZoomTrack(true);
    updateZoomFromTrackClientY(e.clientY);
  };

  const handleZoomTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingZoomTrack) return;
    e.stopPropagation();
    updateZoomFromTrackClientY(e.clientY);
  };

  const handleZoomTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingZoomTrack) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDraggingZoomTrack(false);
  };

  const handlePhotoPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= MIN_ZOOM) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingPhoto(true);
    panDragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePhotoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingPhoto || !panDragStartRef.current) return;
    const dx = e.clientX - panDragStartRef.current.pointerX;
    const dy = e.clientY - panDragStartRef.current.pointerY;
    const maxOffset = (zoom - 1) * 260;
    setPan({
      x: Math.max(-maxOffset, Math.min(maxOffset, panDragStartRef.current.originX + dx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, panDragStartRef.current.originY + dy)),
    });
  };

  const handlePhotoPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingPhoto) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDraggingPhoto(false);
    panDragStartRef.current = null;
  };

  const zoomPercent = Math.round(zoom * 100);
  const zoomRatio = ((zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100;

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
            <div
              className={`w-full h-full rounded-lg overflow-hidden ${
                photo.gridBgClass ?? 'bg-[#FCEEF2]'
              }`}
            >
              <div className={`w-full h-full ${photo.gridScaleClass ?? ''}`}>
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
            </div>
          </button>
        ))}
      </div>

      {/* Clean Full-Resolution Lightbox with Side Vertical Zoom Scroll */}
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

              <div className="flex items-center gap-2">
                {zoom > MIN_ZOOM && (
                  <button
                    type="button"
                    onClick={resetZoom}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFF8FA] hover:bg-[#FCE7ED] text-[#50142A] border border-[#EBCAD5] text-xs font-ui-hi transition-colors shrink-0 tabular-nums"
                    aria-label="Reset zoom"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#9D174D]" aria-hidden="true" />
                    <span>{zoomPercent}%</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="p-2 rounded-lg bg-[#FFF8FA] hover:bg-[#FCE7ED] text-[#50142A] border border-[#EBCAD5] transition-colors shrink-0"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              className={`relative flex-1 min-h-[300px] bg-[#190810] flex items-center justify-center p-3 sm:p-5 overflow-hidden select-none ${
                zoom > MIN_ZOOM
                  ? isDraggingPhoto
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                  : 'cursor-zoom-in'
              }`}
              onDoubleClick={() => {
                if (zoom > MIN_ZOOM) {
                  resetZoom();
                } else {
                  applyZoom(2);
                }
              }}
              onWheel={(e) => {
                const delta = e.deltaY < 0 ? 0.15 : -0.15;
                applyZoom(zoom + delta);
              }}
              onPointerDown={handlePhotoPointerDown}
              onPointerMove={handlePhotoPointerMove}
              onPointerUp={handlePhotoPointerUp}
              onPointerCancel={handlePhotoPointerUp}
            >
              <img
                src={activePhoto.src}
                alt={activePhoto.alt}
                draggable={false}
                referrerPolicy="no-referrer"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
                className={`${
                  activePhoto.enlargeInLightbox
                    ? 'w-[min(86vw,680px)] max-w-full h-auto max-h-[72vh]'
                    : 'max-w-full max-h-[75vh] w-auto h-auto'
                } object-contain rounded-lg ${
                  isDraggingPhoto || isDraggingZoomTrack
                    ? 'transition-none'
                    : 'transition-transform duration-150 ease-out'
                }`}
              />

              {/* Previous & Next Photo Arrows */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + SAMISHTHA_MEMORY_PHOTOS.length) %
                      SAMISHTHA_MEMORY_PHOTOS.length
                  );
                }}
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-[#FFF8FA]/90 hover:bg-[#FFF8FA] text-[#50142A] border border-[#EBCAD5] shadow-md transition-colors"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex + 1) % SAMISHTHA_MEMORY_PHOTOS.length
                  );
                }}
                className="absolute right-14 sm:right-16 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-[#FFF8FA]/90 hover:bg-[#FFF8FA] text-[#50142A] border border-[#EBCAD5] shadow-md transition-colors"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Floating Side Vertical Zoom Scroll Bar (0px layout impact on photo size) */}
              <div
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onWheel={(e) => {
                  e.stopPropagation();
                  const delta = e.deltaY < 0 ? 0.15 : -0.15;
                  applyZoom(zoom + delta);
                }}
                className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-2 py-2.5 px-1.5 rounded-full bg-[#1F0711]/85 border border-[#EBCAD5]/35 backdrop-blur-md shadow-lg"
                aria-label="Vertical zoom control"
              >
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.25)}
                  disabled={zoom >= MAX_ZOOM}
                  className="p-1.5 rounded-full text-[#FFF8FA] hover:bg-[#9D174D]/80 disabled:opacity-35 transition-colors"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                {/* Vertical Draggable Scroll Track */}
                <div
                  ref={zoomTrackRef}
                  role="slider"
                  tabIndex={0}
                  aria-label="Photo zoom level"
                  aria-valuemin={100}
                  aria-valuemax={300}
                  aria-valuenow={zoomPercent}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                      e.preventDefault();
                      applyZoom(zoom + 0.15);
                    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                      e.preventDefault();
                      applyZoom(zoom - 0.15);
                    }
                  }}
                  onPointerDown={handleZoomTrackPointerDown}
                  onPointerMove={handleZoomTrackPointerMove}
                  onPointerUp={handleZoomTrackPointerUp}
                  onPointerCancel={handleZoomTrackPointerUp}
                  className="relative w-5 h-32 sm:h-40 flex items-center justify-center cursor-ns-resize touch-none"
                >
                  {/* Track Rail */}
                  <div className="w-1 h-full rounded-full bg-[#FFF8FA]/25 overflow-hidden relative">
                    {/* Filled Zoom Progress from Bottom */}
                    <div
                      style={{ height: `${zoomRatio}%` }}
                      className="absolute bottom-0 inset-x-0 bg-[#F472B6] rounded-full"
                    />
                  </div>
                  {/* Draggable Thumb */}
                  <div
                    style={{ bottom: `calc(${zoomRatio}% - 7px)` }}
                    className="absolute left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#FFF8FA] border-2 border-[#9D174D] shadow-md pointer-events-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.25)}
                  disabled={zoom <= MIN_ZOOM}
                  className="p-1.5 rounded-full text-[#FFF8FA] hover:bg-[#9D174D]/80 disabled:opacity-35 transition-colors"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={resetZoom}
                  title="Reset zoom to 100%"
                  className="text-[10px] font-ui-hi font-medium text-[#FCE7ED] hover:text-white tabular-nums px-1"
                >
                  {zoomPercent}%
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
