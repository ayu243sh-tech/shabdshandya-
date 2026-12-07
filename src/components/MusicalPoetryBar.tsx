import React from 'react';
import {
  Download,
  Loader2,
  Music2,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  ALL_RAGA_KEYS,
  INSTRUMENT_LABELS,
  RAGA_PRESETS,
  TAAL_LABELS,
} from '../data/ragaPresets';
import { MusicalPlayMode } from '../hooks/useMusicalRecitation';
import { RecitationEngine, RecitationStatus, VoicePreset } from '../hooks/useVoiceRecitation';
import {
  MusicalArrangementPlan,
  MusicalInstrument,
  RagaKey,
} from '../types/poetry';

interface MusicalPoetryBarProps {
  mode: MusicalPlayMode;
  status: RecitationStatus;
  engine: RecitationEngine;
  analyzingPlan: boolean;
  plan: MusicalArrangementPlan | null;
  selectedRaga: RagaKey;
  selectedInstrument: MusicalInstrument;
  voicePreset: VoicePreset;
  musicVolume: number;
  rate: number;
  activeSwara: string;
  progress: number;
  errorMessage?: string;
  exportingWav?: boolean;
  onChangeMode: (mode: MusicalPlayMode) => void;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onChangeRaga: (raga: RagaKey) => void;
  onChangeInstrument: (inst: MusicalInstrument) => void;
  onChangeVoice: (voice: VoicePreset) => void;
  onChangeMusicVolume: (vol: number) => void;
  onChangeRate: (rate: number) => void;
  onExportWav: () => void;
  onAnalyzePreview: () => void;
}

const SPEED_OPTIONS = [0.85, 1.0, 1.15];
const INSTRUMENT_KEYS: MusicalInstrument[] = ['bansuri', 'santoor', 'sitar', 'tanpura'];

export const MusicalPoetryBar: React.FC<MusicalPoetryBarProps> = ({
  mode,
  status,
  engine,
  analyzingPlan,
  plan,
  selectedRaga,
  selectedInstrument,
  voicePreset,
  musicVolume,
  rate,
  activeSwara,
  progress,
  errorMessage,
  exportingWav = false,
  onChangeMode,
  onTogglePlayPause,
  onStop,
  onChangeRaga,
  onChangeInstrument,
  onChangeVoice,
  onChangeMusicVolume,
  onChangeRate,
  onExportWav,
  onAnalyzePreview,
}) => {
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading' || analyzingPlan;
  const isActive = isPlaying || status === 'paused';

  const ragaPreset = RAGA_PRESETS[selectedRaga];
  const activeTaalName =
    plan?.taalName || TAAL_LABELS[ragaPreset.defaultTaal].nameHi;

  const primaryButtonLabel = (() => {
    if (analyzingPlan) return 'भाव व राग विश्लेषण जारी…';
    if (status === 'loading') return 'स्वर-संगीत तैयार हो रहा है…';
    if (isPlaying) return mode === 'ragaTune' ? 'राग धुन रोकें' : 'वाचन रोकें';
    if (status === 'paused') return 'आगे सुनें';
    if (mode === 'laySur') return 'लय-सुर में सुनें';
    if (mode === 'ragaTune') return 'AI राग धुन सुनें';
    return 'कविता सुनें';
  })();

  return (
    <div className="bg-[#F5EFE4] border border-[#DDD3C2] rounded-xl px-4 sm:px-5 py-4 space-y-3.5">
      {/* Row 1: Primary Playback Action + 3-Mode Studio Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onTogglePlayPause}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#9A3412] text-[#FBF7F0] rounded-lg hover:bg-[#7C2D12] disabled:opacity-60 text-xs sm:text-sm font-ui-hi font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" aria-hidden="true" />
            ) : mode === 'voice' ? (
              <Play className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Music2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{primaryButtonLabel}</span>
          </button>

          {isActive && (
            <button
              type="button"
              onClick={onStop}
              title="बंद करें"
              aria-label="बंद करें"
              className="p-2.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#DDD3C2] bg-[#FBF7F0] text-[#57534E] hover:text-[#9A3412] transition-colors"
            >
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Mode Segmented Control */}
        <div
          role="tablist"
          aria-label="काव्य श्रवण शैली"
          className="flex flex-wrap items-center gap-1 p-1 bg-[#EFE6D6] rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'laySur'}
            onClick={() => onChangeMode('laySur')}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'laySur'
                ? 'bg-[#FBF7F0] text-[#1C1917] font-medium shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            भाव-संगीत (राग-लय)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'ragaTune'}
            onClick={() => onChangeMode('ragaTune')}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'ragaTune'
                ? 'bg-[#FBF7F0] text-[#1C1917] font-medium shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            AI राग धुन
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'voice'}
            onClick={() => onChangeMode('voice')}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'voice'
                ? 'bg-[#FBF7F0] text-[#1C1917] font-medium shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            सादा वाचन
          </button>
        </div>
      </div>

      {/* Row 2: Zero-Pill Editorial AI Raga / Ras Direction Line */}
      {mode !== 'voice' && (
        <div className="pt-2.5 border-t border-[#DDD3C2]/80 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-ui-hi text-[#57534E]">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="font-medium text-[#1C1917]">{ragaPreset.nameHi}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTaalName}</span>
              <span aria-hidden="true">·</span>
              <span>{INSTRUMENT_LABELS[selectedInstrument]}</span>
              {plan?.rasLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9A3412] font-medium">{plan.rasLabel}</span>
                </>
              )}
              {isPlaying && activeSwara && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9A3412] font-semibold tabular-nums">
                    स्वर: {activeSwara}
                  </span>
                </>
              )}
            </div>

            {!plan && !analyzingPlan && (
              <button
                type="button"
                onClick={onAnalyzePreview}
                className="inline-flex items-center gap-1 text-xs font-ui-hi text-[#9A3412] hover:underline whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>AI भाव-राग चुनें</span>
              </button>
            )}
          </div>

          {plan?.poeticDirectionNote && (
            <p className="text-xs font-prose-hi italic text-[#57534E] leading-relaxed">
              “{plan.poeticDirectionNote}”
            </p>
          )}
        </div>
      )}

      {/* Row 3: Subtle Musical & Voice Adjustment Strip */}
      <div className="pt-2.5 border-t border-[#DDD3C2]/80 flex flex-wrap items-center justify-between gap-3">
        {mode !== 'voice' ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 text-xs font-ui-hi text-[#57534E]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
              <select
                aria-label="राग चुनें"
                value={selectedRaga}
                onChange={(e) => onChangeRaga(e.target.value as RagaKey)}
                className="bg-[#EFE6D6] border border-[#DDD3C2] rounded-md px-2.5 py-1.5 text-xs font-ui-hi text-[#1C1917] focus:outline-none focus:border-[#9A3412]"
              >
                {ALL_RAGA_KEYS.map((rk) => (
                  <option key={rk} value={rk}>
                    {RAGA_PRESETS[rk].nameHi}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-1 p-0.5 bg-[#EFE6D6] rounded-md">
              {INSTRUMENT_KEYS.filter((k) => !(mode === 'ragaTune' && k === 'tanpura')).map(
                (inst) => (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => onChangeInstrument(inst)}
                    className={`px-2.5 py-1 text-[11px] font-ui-hi rounded transition-colors whitespace-nowrap ${
                      selectedInstrument === inst
                        ? 'bg-[#FBF7F0] text-[#1C1917] font-medium shadow-sm'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {INSTRUMENT_LABELS[inst]}
                  </button>
                )
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-[11px] font-ui-hi text-[#57534E]">
              <Volume2 className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
              <input
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={musicVolume}
                aria-label="संगीत स्तर"
                onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                className="w-20 accent-[#9A3412] cursor-pointer"
              />
            </label>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs font-ui-hi text-[#78716C]">
            <Volume2 className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
            <span>
              {engine === 'gemini'
                ? 'AI सजीव हिंदी पाठ'
                : engine === 'browser'
                  ? 'ब्राउज़र हिंदी स्वर'
                  : 'सादा हिंदी पाठ'}
            </span>
          </div>
        )}

        {/* Right Group: Voice / WAV Export + Speed */}
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'ragaTune' ? (
            <button
              type="button"
              onClick={onExportWav}
              disabled={exportingWav}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-ui-hi font-medium bg-[#EFE6D6] hover:bg-[#E7DAC4] text-[#1C1917] rounded-md transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {exportingWav ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#9A3412]" aria-hidden="true" />
              )}
              <span>{exportingWav ? 'फ़ाइल बन रही…' : 'धुन डाउनलोड (.wav)'}</span>
            </button>
          ) : (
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
          )}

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

      {/* Hairline Progress Bar */}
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
