import React from 'react';
import { Loader2, Pause, Play, Square, Volume2 } from 'lucide-react';
import { RecitationEngine, RecitationStatus, VoicePreset } from '../hooks/useVoiceRecitation';

interface VoiceRecitationBarProps {
  label: string;
  status: RecitationStatus;
  engine: RecitationEngine;
  rate: number;
  voicePreset: VoicePreset;
  progress: number;
  errorMessage?: string;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onChangeRate: (rate: number) => void;
  onChangeVoice: (voice: VoicePreset) => void;
  compact?: boolean;
}

const SPEED_OPTIONS = [0.85, 1.0, 1.15];

export const VoiceRecitationBar: React.FC<VoiceRecitationBarProps> = ({
  label,
  status,
  engine,
  rate,
  voicePreset,
  progress,
  errorMessage,
  onTogglePlayPause,
  onStop,
  onChangeRate,
  onChangeVoice,
  compact = false,
}) => {
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const isActive = isPlaying || status === 'paused';

  return (
    <div
      className={`bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl ${
        compact ? 'px-4 py-3' : 'px-4 sm:px-5 py-3.5'
      } space-y-2.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onTogglePlayPause}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-60 text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {isLoading
                ? 'स्वर तैयार हो रहा है…'
                : isPlaying
                  ? 'वाचन रोकें'
                  : status === 'paused'
                    ? 'आगे सुनें'
                    : label}
            </span>
          </button>

          {isActive && (
            <button
              type="button"
              onClick={onStop}
              title="वाचन बंद करें"
              aria-label="वाचन बंद करें"
              className="p-2.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#DDD3C2] bg-[#FBF7F0] text-[#57534E] hover:text-[#9A3412] transition-colors"
            >
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <div className="hidden sm:flex items-center gap-1.5 text-xs font-ui-hi text-[#78716C] min-w-0">
            <Volume2 className="w-3.5 h-3.5 text-[#9A3412] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {engine === 'gemini'
                ? 'AI सजीव हिंदी पाठ'
                : engine === 'browser'
                  ? 'ब्राउज़र हिंदी स्वर'
                  : 'हिंदी वाचन'}
            </span>
          </div>
        </div>

        {/* Speed & Voice Preset Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-[#EFE6D6] rounded-md">
            <button
              type="button"
              onClick={() => onChangeVoice('Kore')}
              className={`px-2.5 py-1 text-[11px] font-ui-hi rounded transition-colors whitespace-nowrap ${
                voicePreset === 'Kore'
                  ? 'bg-[#FBF7F0] text-[#1C1917] font-medium shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              सौम्य स्वर
            </button>
            <button
              type="button"
              onClick={() => onChangeVoice('Charon')}
              className={`px-2.5 py-1 text-[11px] font-ui-hi rounded transition-colors whitespace-nowrap ${
                voicePreset === 'Charon'
                  ? 'bg-[#FBF7F0] text-[#1C1917] font-medium shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              गंभीर स्वर
            </button>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-[#EFE6D6] rounded-md">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onChangeRate(opt)}
                className={`px-2 py-1 text-[11px] font-ui-hi tabular-nums rounded transition-colors ${
                  rate === opt
                    ? 'bg-[#FBF7F0] text-[#1C1917] font-medium shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hairline Reading Progress Track */}
      {(isActive || progress > 0) && (
        <div className="h-1 w-full bg-[#DDD3C2] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#9A3412] transition-all duration-300"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      )}

      {errorMessage && (
        <p className="text-xs font-ui-hi text-[#9A3412]">{errorMessage}</p>
      )}
    </div>
  );
};
