import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';

type NoteId = 'dec19' | 'dec20' | 'dec21';

interface DatedNoteMeta {
  id: NoteId;
  dateHeading: string;
}

const DATED_NOTES: DatedNoteMeta[] = [
  { id: 'dec19', dateHeading: '19 December 2026' },
  { id: 'dec20', dateHeading: '20 December 2026' },
  { id: 'dec21', dateHeading: '21 December 2026' },
];

const BandagedHeartIcon: React.FC = () => (
  <svg
    viewBox="0 0 36 32"
    className="w-8 h-8 mx-auto"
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
  const [activeNoteId, setActiveNoteId] = useState<NoteId | null>(null);

  useEffect(() => {
    if (!activeNoteId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveNoteId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeNoteId]);

  const activeNote = DATED_NOTES.find((n) => n.id === activeNoteId) ?? null;

  return (
    <>
      <div
        aria-label="19 December 2026, 20 December 2026 and 21 December 2026 Notes"
        className="mb-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7">
          {DATED_NOTES.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => setActiveNoteId(note.id)}
              className="group bg-[#F5F0E6] border border-[#C9A042]/45 hover:border-[#121B36] rounded-2xl px-6 py-6 sm:py-7 text-left flex items-center justify-between gap-4 transition-colors shadow-[0_2px_10px_-6px_rgba(18,27,54,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A042]"
            >
              <h2 className="font-display-hi text-xl sm:text-2xl text-[#121B36] group-hover:text-[#A97B1E] transition-colors tracking-wide">
                {note.dateHeading}
              </h2>

              <span className="inline-flex items-center gap-1 text-xs font-ui-hi font-medium text-[#A97B1E] shrink-0 whitespace-nowrap">
                <span>पढ़ें</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Modal Reader for Selected Date */}
      {activeNote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeNote.dateHeading}
          onClick={() => setActiveNoteId(null)}
          className="fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#F5EFE4] border border-[#DDD3C2] rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#DDD3C2] flex items-center justify-between gap-4 bg-[#EFE6D6]">
              <h2 className="font-display-hi text-2xl text-[#1C1917] tracking-wide">
                {activeNote.dateHeading}
              </h2>
              <button
                type="button"
                onClick={() => setActiveNoteId(null)}
                aria-label="Close"
                className="p-2 rounded-lg hover:bg-[#E4D7C1] text-[#1C1917] transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-7 sm:p-9">
              {activeNote.id === 'dec19' && (
                <div className="flex flex-col items-center justify-center text-center space-y-5">
                  <p className="font-prose-hi text-2xl font-medium text-[#991B1B] leading-snug">
                    ‘Sometimes efforts are useless’
                  </p>

                  <BandagedHeartIcon />

                  <blockquote className="font-prose-hi text-lg leading-relaxed space-y-1.5">
                    <p className="text-[#1C1917] font-semibold">
                      “When you love someone more than they deserve,
                    </p>
                    <p className="text-[#6B4A1E] font-medium">
                      Surely they will hurt you more than you deserve.”
                    </p>
                  </blockquote>
                </div>
              )}

              {activeNote.id === 'dec20' && (
                <div className="flex flex-col items-center justify-center text-center space-y-5">
                  <div className="font-prose-hi text-lg text-[#1C1917] font-medium leading-relaxed space-y-0.5">
                    <p>If a person can love you Unconditionally, then</p>
                    <p>That person can hate you Unbelievable also !</p>
                  </div>

                  <p className="font-prose-hi text-2xl font-semibold text-[#1E1B75] leading-snug">
                    Because !
                  </p>

                  <blockquote className="border-l-[3px] border-[#1C1917] pl-4 text-left font-prose-hi text-lg font-medium text-[#7F1D1D] leading-relaxed">
                    <p>“A beautiful mirror can turn into,</p>
                    <p>Dangerous weapon when broken.”</p>
                  </blockquote>
                </div>
              )}

              {activeNote.id === 'dec21' && (
                <div className="flex flex-col items-center justify-center text-center py-4">
                  <blockquote className="font-prose-hi text-xl sm:text-2xl font-medium text-[#1C1917] leading-relaxed space-y-2">
                    <p>chlo aaj phir ek raat ched dete hai,</p>
                    <p className="text-[#9A3412]">asish aur riya ki bat ched dete hai</p>
                  </blockquote>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
