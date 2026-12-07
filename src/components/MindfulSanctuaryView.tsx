import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  BookmarkCheck,
  CloudRain,
  Loader2,
  Moon,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Sun,
  Timer,
  Volume2,
  Wand2,
  Waves,
  Wind,
} from 'lucide-react';
import { PRAYER_TRADITIONS, SANCTUARY_ARTWORKS } from '../data/curatedPrayers';
import { RAGA_PRESETS } from '../data/ragaPresets';
import {
  BreathingPhase,
  TraditionFilter,
  useMindfulSanctuary,
} from '../hooks/useMindfulSanctuary';
import { TraditionEmblem } from './TraditionEmblem';

interface MindfulSanctuaryViewProps {
  userUid?: string;
}

const SPEED_OPTIONS = [0.85, 0.92, 1.0];
const SLEEP_OPTIONS: Array<0 | 10 | 20 | 30> = [0, 10, 20, 30];

const PHASE_LABEL_HI: Record<BreathingPhase, { title: string; cue: string }> = {
  inhale: { title: 'श्वास भरें (पूरक)', cue: 'नाक से धीरे-धीरे भीतर खींचें' },
  hold: { title: 'रोकें (कुंभक)', cue: 'भीतर शांत स्थिरता अनुभव करें' },
  exhale: { title: 'छोड़ें (रेचक)', cue: 'सारी थकान बाहर बहने दें' },
};

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MindfulSanctuaryView: React.FC<MindfulSanctuaryViewProps> = ({ userUid }) => {
  const s = useMindfulSanctuary(userUid);
  const [imageFailed, setImageFailed] = useState<boolean>(false);

  const isDusk = s.theme === 'dusk';

  // Cohesive Dual-Theme Token System (Zero split-brain contrast)
  const shellTheme = isDusk
    ? 'bg-[#131722] text-[#EDE6D8]'
    : 'bg-[#FBF7F0] text-[#1C1917]';
  const surfaceCard = isDusk
    ? 'bg-[#1B2030] border-[#2B3348]'
    : 'bg-[#F5EFE4] border-[#DDD3C2]';
  const subSurface = isDusk
    ? 'bg-[#22293C] border-[#333D57]'
    : 'bg-[#EFE6D6] border-[#DDD3C2]';
  const dividerClass = isDusk ? 'border-[#2B3348]' : 'border-[#DDD3C2]';
  const primaryText = isDusk ? 'text-[#EDE6D8] tracking-[0.01em]' : 'text-[#1C1917]';
  const secondaryText = isDusk ? 'text-[#C2B9AA]' : 'text-[#57534E]';
  const mutedText = isDusk ? 'text-[#9A9284]' : 'text-[#78716C]';
  const accentText = isDusk ? 'text-[#F59E0B]' : 'text-[#9A3412]';
  const primaryBtn = isDusk
    ? 'bg-[#D97706] hover:bg-[#B45309] text-[#131722] font-semibold'
    : 'bg-[#9A3412] hover:bg-[#7C2D12] text-[#FBF7F0] font-medium';
  const tabActive = isDusk
    ? 'bg-[#131722] text-[#EDE6D8] shadow-sm'
    : 'bg-[#FBF7F0] text-[#1C1917] shadow-sm';
  const tabInactive = isDusk
    ? 'text-[#C2B9AA] hover:text-[#EDE6D8]'
    : 'text-[#57534E] hover:text-[#1C1917]';

  const heroArtUrl =
    s.traditionFilter === 'ambientOnly'
      ? SANCTUARY_ARTWORKS.ghat
      : s.selectedPrayer.artworkUrl;

  const isVoiceLoading = s.voiceStatus === 'loading';
  const isVoicePlaying = s.voiceStatus === 'playing';
  const isVoiceActive = isVoicePlaying || s.voiceStatus === 'paused';
  const isPrayerSaved = s.favoriteIds.includes(s.selectedPrayer.id);

  // Breathing Ring Scale (strictly GPU transform + opacity)
  const breathScale = !s.breathActive
    ? 0.88
    : s.breathPhase === 'inhale'
      ? 1.14
      : s.breathPhase === 'hold'
        ? 1.14
        : 0.8;

  return (
    <div className={`min-h-[calc(100vh-4.5rem)] transition-colors duration-300 ${shellTheme}`}>
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
        {/* Hero Split + Immediate Dusk Toggle */}
        <section className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-8 border-b ${dividerClass}`}>
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className={`text-xs font-ui-hi ${accentText}`}>
                  संध्या सुकून · सर्वधर्म प्रार्थना व ध्यान कक्ष
                </p>

                {/* Parchment <-> Deep Dusk Switch */}
                <div
                  role="group"
                  aria-label="संध्या दृश्य थीम चुनें"
                  className={`inline-flex items-center gap-1 p-1 rounded-lg border ${subSurface}`}
                >
                  <button
                    type="button"
                    onClick={() => s.setTheme('parchment')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      !isDusk ? tabActive : tabInactive
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>पार्चमेंट</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => s.setTheme('dusk')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-ui-hi rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isDusk ? tabActive : tabInactive
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>गोधूलि-संध्या</span>
                  </button>
                </div>
              </div>

              <h1 className={`font-display-hi text-3xl sm:text-5xl leading-[1.18] text-balance ${primaryText}`}>
                ढलती शाम में मन की शांति और आस्था का विश्राम
              </h1>

              <p className={`font-prose-hi text-base sm:text-lg leading-relaxed max-w-2xl ${secondaryText}`}>
                दिन भर की भागदौड़ के बाद छह आध्यात्मिक परंपराओं की संध्या प्रार्थनाएँ सुनें, पंक्ति-दर-पंक्ति भावार्थ पढ़ें, वर्षा व राग-संगीत का संतुलन मिलाएँ और ४-७-८ श्वास के साथ विश्राम करें।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => void s.toggleAmbient()}
                className={`inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg text-sm font-ui-hi transition-colors whitespace-nowrap shrink-0 ${primaryBtn}`}
              >
                <Music2 className="w-4 h-4" aria-hidden="true" />
                <span>{s.ambientPlaying ? 'ध्यान ध्वनि बंद करें' : 'संध्या ध्यान ध्वनि चलाएँ'}</span>
              </button>

              <button
                type="button"
                onClick={() => s.setShowFavoritesOnly(!s.showFavoritesOnly)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border text-xs sm:text-sm font-ui-hi transition-colors whitespace-nowrap shrink-0 ${surfaceCard} ${primaryText}`}
              >
                <Bookmark className="w-4 h-4" aria-hidden="true" />
                <span className="tabular-nums">
                  {s.showFavoritesOnly ? 'सभी प्रार्थनाएँ देखें' : `सहेजी गई (${s.favoriteIds.length})`}
                </span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className={`relative w-full h-full min-h-[240px] sm:min-h-[300px] rounded-2xl overflow-hidden border ${dividerClass}`}>
              {!imageFailed ? (
                <img
                  src={heroArtUrl}
                  alt="संध्या सुकून का शांत गोधूलि दृश्य"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#23293E] via-[#3A2B36] to-[#7C2D12]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-[#FBF7F0]">
                <p className="text-xs font-ui-hi opacity-85 mb-1">
                  {s.selectedPrayer.traditionLabelHi} परंपरा · {RAGA_PRESETS[s.selectedPrayer.recommendedRaga].nameHi}
                </p>
                <p className="font-display-hi text-xl sm:text-2xl leading-snug">
                  {s.selectedPrayer.title}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Operational Wellness Strip (Zero pills, clean typographic separators) */}
        <div className={`flex flex-wrap items-center justify-between gap-3 pb-4 border-b text-xs font-ui-hi ${dividerClass} ${mutedText}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={primaryText}>
              संध्या वातावरण: {s.ambientPlaying ? 'प्रकृति व राग सक्रिय' : 'मौन'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              श्वास चक्र पूर्ण: {s.breathCycles}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              स्लीप टाइमर:{' '}
              {s.sleepTotalMinutes > 0
                ? formatCountdown(s.sleepSecondsLeft)
                : 'बंद'}
            </span>
          </div>
          {s.sleepCompletedNotice && (
            <span className={accentText}>
              स्लीप टाइमर पूर्ण — शुभ संध्या व शांत विश्राम।
            </span>
          )}
        </div>

        {/* 6 Religion / Spiritual Section Tabs + Pure Ambient Filter */}
        <section aria-label="धर्म व परंपरा अनुभाग" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className={`font-display-hi text-2xl ${primaryText}`}>
              सर्वधर्म संध्या प्रार्थना अनुभाग
            </h2>
            <span className={`text-xs font-ui-hi tabular-nums ${mutedText}`}>
              {s.traditionFilter === 'ambientOnly'
                ? 'केवल ध्यान संगीत'
                : `${s.filteredPrayers.length} प्रार्थनाएँ`}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="धर्म अनुसार प्रार्थना चुनें"
            className={`flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl border ${subSurface}`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={s.traditionFilter === 'all'}
              onClick={() => s.setTraditionFilter('all')}
              className={`px-3.5 py-2 min-h-[40px] text-xs font-ui-hi rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                s.traditionFilter === 'all' ? tabActive : tabInactive
              }`}
            >
              सभी परंपराएँ
            </button>

            {PRAYER_TRADITIONS.map((tr) => {
              const active = s.traditionFilter === tr.key;
              return (
                <button
                  key={tr.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => s.setTraditionFilter(tr.key as TraditionFilter)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-ui-hi rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active ? tabActive : tabInactive
                  }`}
                >
                  <TraditionEmblem tradition={tr.key} className="w-3.5 h-3.5" />
                  <span>{tr.labelHi}</span>
                </button>
              );
            })}

            <button
              type="button"
              role="tab"
              aria-selected={s.traditionFilter === 'ambientOnly'}
              onClick={() => {
                s.setTraditionFilter('ambientOnly');
                if (!s.ambientPlaying) void s.toggleAmbient();
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-ui-hi rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                s.traditionFilter === 'ambientOnly' ? tabActive : tabInactive
              }`}
            >
              <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>केवल ध्यान संगीत</span>
            </button>
          </div>

          {/* Prayer Cards Grid (hidden only in pure ambientOnly focus) */}
          {s.traditionFilter !== 'ambientOnly' && (
            s.filteredPrayers.length === 0 ? (
              <div className={`p-8 rounded-xl border text-center ${surfaceCard}`}>
                <p className={`text-sm font-ui-hi mb-3 ${secondaryText}`}>
                  सहेजी गई प्रार्थनाओं की सूची अभी खाली है।
                </p>
                <button
                  type="button"
                  onClick={() => s.setShowFavoritesOnly(false)}
                  className={`px-4 py-2 min-h-[40px] text-xs font-ui-hi rounded-lg ${primaryBtn}`}
                >
                  सभी प्रार्थनाएँ दिखाएँ
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {s.filteredPrayers.map((prayer) => {
                  const isSelected = prayer.id === s.selectedPrayer.id;
                  const saved = s.favoriteIds.includes(prayer.id);
                  return (
                    <div
                      key={prayer.id}
                      className={`rounded-xl border p-5 flex flex-col justify-between transition-colors ${surfaceCard} ${
                        isSelected
                          ? isDusk
                            ? 'ring-1 ring-[#D97706] border-[#D97706]'
                            : 'ring-1 ring-[#9A3412] border-[#9A3412]'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => s.selectPrayer(prayer)}
                        className="text-left block w-full space-y-2"
                      >
                        <div className={`flex items-center gap-2 text-xs font-ui-hi ${mutedText}`}>
                          <TraditionEmblem tradition={prayer.tradition} className={`w-3.5 h-3.5 ${accentText}`} />
                          <span className={accentText}>{prayer.traditionLabelHi}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{RAGA_PRESETS[prayer.recommendedRaga].nameHi}</span>
                        </div>
                        <h3 className={`font-display-hi text-xl leading-snug ${primaryText}`}>
                          {prayer.title}
                        </h3>
                        <p className={`text-xs font-ui-hi line-clamp-2 leading-relaxed ${secondaryText}`}>
                          {prayer.subtitle}
                        </p>
                      </button>

                      <div className={`pt-3 mt-4 border-t flex items-center justify-between text-xs font-ui-hi ${dividerClass}`}>
                        <button
                          type="button"
                          onClick={() => s.selectPrayer(prayer)}
                          className={`font-medium hover:underline ${accentText}`}
                        >
                          {isSelected ? 'चयनित प्रार्थना' : 'प्रार्थना खोलें'}
                        </button>
                        <button
                          type="button"
                          onClick={() => s.toggleFavorite(prayer.id)}
                          aria-label={saved ? 'सहेजी सूची से हटाएँ' : 'प्रार्थना सहेजें'}
                          className={`p-1.5 rounded-md transition-colors ${mutedText} ${
                            isDusk ? 'hover:text-[#F59E0B]' : 'hover:text-[#9A3412]'
                          }`}
                        >
                          {saved ? (
                            <BookmarkCheck className={`w-4 h-4 ${accentText}`} aria-hidden="true" />
                          ) : (
                            <Bookmark className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </section>

        {/* Main 2-Column Sanctuary Stage (7 cols Prayer & Live Meaning · 5 cols Mixer, Breathing, Timer) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Stage: Active Prayer Player + Synchronized Meaning + AI Contemplation */}
          <article className={`lg:col-span-7 rounded-2xl border p-6 sm:p-8 space-y-6 ${surfaceCard}`}>
            <header className={`pb-5 border-b space-y-2.5 ${dividerClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className={`flex items-center gap-2 text-xs font-ui-hi ${mutedText}`}>
                  <TraditionEmblem tradition={s.selectedPrayer.tradition} className={`w-4 h-4 ${accentText}`} />
                  <span className={accentText}>{s.selectedPrayer.traditionLabelHi}</span>
                  <span aria-hidden="true">·</span>
                  <span>{s.selectedPrayer.originText}</span>
                </div>
                <button
                  type="button"
                  onClick={() => s.toggleFavorite(s.selectedPrayer.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-ui-hi rounded-lg border transition-colors whitespace-nowrap ${subSurface} ${primaryText}`}
                >
                  {isPrayerSaved ? (
                    <BookmarkCheck className={`w-3.5 h-3.5 ${accentText}`} aria-hidden="true" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isPrayerSaved ? 'सहेजी गई' : 'सहेजें'}</span>
                </button>
              </div>

              <h2 className={`font-display-hi text-2xl sm:text-3xl leading-snug text-balance ${primaryText}`}>
                {s.selectedPrayer.title}
              </h2>
              <p className={`font-prose-hi text-base leading-relaxed ${secondaryText}`}>
                {s.selectedPrayer.eveningContextHi}
              </p>
            </header>

            {/* Prayer Voice Recitation Bar */}
            <div className={`rounded-xl border p-4 space-y-3 ${subSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={s.togglePrayerPlayback}
                    disabled={isVoiceLoading}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-ui-hi transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${primaryBtn}`}
                  >
                    {isVoiceLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : isVoicePlaying ? (
                      <Pause className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Play className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {isVoiceLoading
                        ? 'प्रार्थना स्वर तैयार…'
                        : isVoicePlaying
                          ? 'पाठ रोकें'
                          : s.voiceStatus === 'paused'
                            ? 'आगे सुनें'
                            : 'प्रार्थना सुनें'}
                    </span>
                  </button>

                  {isVoiceActive && (
                    <button
                      type="button"
                      onClick={s.stopVoiceOnly}
                      aria-label="पाठ बंद करें"
                      className={`p-2.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border transition-colors ${surfaceCard} ${primaryText}`}
                    >
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Voice & Calm Speed Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className={`flex items-center gap-1 p-0.5 rounded-md border ${surfaceCard}`}>
                    <button
                      type="button"
                      onClick={() => s.setVoicePreset('Kore')}
                      className={`px-2.5 py-1 text-[11px] font-ui-hi rounded transition-colors whitespace-nowrap ${
                        s.voicePreset === 'Kore' ? tabActive : tabInactive
                      }`}
                    >
                      सौम्य स्वर
                    </button>
                    <button
                      type="button"
                      onClick={() => s.setVoicePreset('Charon')}
                      className={`px-2.5 py-1 text-[11px] font-ui-hi rounded transition-colors whitespace-nowrap ${
                        s.voicePreset === 'Charon' ? tabActive : tabInactive
                      }`}
                    >
                      गंभीर स्वर
                    </button>
                  </div>

                  <div className={`flex items-center gap-1 p-0.5 rounded-md border ${surfaceCard}`}>
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => s.setRate(opt)}
                        className={`px-2 py-1 text-[11px] font-ui-hi tabular-nums rounded transition-colors ${
                          s.rate === opt ? tabActive : tabInactive
                        }`}
                      >
                        {opt}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {(isVoiceActive || s.voiceProgress > 0) && (
                <div className={`h-1 w-full rounded-full overflow-hidden ${isDusk ? 'bg-[#131722]' : 'bg-[#DDD3C2]'}`}>
                  <div
                    className={`h-full transition-all duration-300 ${isDusk ? 'bg-[#D97706]' : 'bg-[#9A3412]'}`}
                    style={{ width: `${Math.round(s.voiceProgress * 100)}%` }}
                  />
                </div>
              )}

              {s.voiceError && (
                <p className={`text-xs font-ui-hi ${accentText}`}>{s.voiceError}</p>
              )}
            </div>

            {/* Sacred Verses with Synchronized Live Hindi Meaning */}
            <div className={`divide-y ${dividerClass}`}>
              {s.selectedPrayer.verses.map((verse, idx) => {
                const isCurrent = s.activeVerseIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`py-5 px-4 rounded-xl transition-colors ${
                      isCurrent
                        ? isDusk
                          ? 'bg-[#D97706]/14 ring-1 ring-[#D97706]/45'
                          : 'bg-[#9A3412]/10 ring-1 ring-[#9A3412]/35'
                        : ''
                    }`}
                  >
                    <div className="flex items-baseline gap-3.5">
                      <span className={`text-xs font-ui-hi tabular-nums w-5 shrink-0 ${isCurrent ? accentText : mutedText}`}>
                        {idx + 1}
                      </span>
                      <div className="space-y-2 flex-1 max-w-prose">
                        <p className={`font-prose-hi text-xl sm:text-[22px] leading-[1.85] ${primaryText}`}>
                          {verse.original}
                        </p>
                        <p className={`text-sm font-ui-hi leading-relaxed ${secondaryText}`}>
                          <span className={`font-medium ${accentText}`}>भावार्थ: </span>
                          {verse.meaningHi}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* On-Demand AI Evening Contemplation */}
            <div className={`pt-5 border-t space-y-4 ${dividerClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className={`text-sm font-ui-hi font-medium ${primaryText}`}>
                  संध्या आत्म-चिंतन (AI शांति मार्गदर्शन)
                </h3>
                <span className={`text-xs font-ui-hi ${mutedText}`}>
                  वैकल्पिक मनोभाव आधारित
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={s.feelingInput}
                  onChange={(e) => s.setFeelingInput(e.target.value)}
                  maxLength={140}
                  placeholder="आज मन कैसा है? (जैसे: थकान, चिंता, कृतज्ञता, अकेलापन)…"
                  className={`flex-1 px-3.5 py-2.5 min-h-[44px] text-sm font-ui-hi rounded-lg border focus:outline-none ${subSurface} ${primaryText}`}
                />
                <button
                  type="button"
                  onClick={() => void s.loadEveningReflection()}
                  disabled={s.loadingReflection}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-ui-hi rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${primaryBtn}`}
                >
                  {s.loadingReflection ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Wand2 className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{s.loadingReflection ? 'चिंतन तैयार…' : 'आत्म-चिंतन सुनें/पढ़ें'}</span>
                </button>
              </div>

              {s.reflection && (
                <div className={`p-4 rounded-xl border space-y-2.5 ${subSurface}`}>
                  <p className={`font-prose-hi text-base leading-relaxed ${primaryText}`}>
                    {s.reflection.reflectionHi}
                  </p>
                  <p className={`text-xs font-ui-hi font-medium ${accentText}`}>
                    संध्या संकल्प: “{s.reflection.affirmationHi}”
                  </p>
                  <p className={`text-xs font-ui-hi tabular-nums ${mutedText}`}>
                    सुझाव: दाईं ओर {s.reflection.suggestedBreathCycles} बार ४-७-८ श्वास चक्र करें।
                  </p>
                </div>
              )}
            </div>
          </article>

          {/* Right Studio (5 cols): Soundscape Mixer + 4-7-8 Breathing + Sleep Timer */}
          <aside className="lg:col-span-5 space-y-6">
            {/* 1. Nature & Raga Soundscape Mixer */}
            <section className={`rounded-2xl border p-6 space-y-5 ${surfaceCard}`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className={`font-display-hi text-xl ${primaryText}`}>
                    संगीत व प्रकृति ध्वनि मिक्सर
                  </h3>
                  <p className={`text-xs font-ui-hi mt-0.5 ${mutedText}`}>
                    राग {RAGA_PRESETS[s.selectedPrayer.recommendedRaga].nameHi} और प्रकृति का संगम
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void s.toggleAmbient()}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-ui-hi rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    s.ambientPlaying ? primaryBtn : `border ${subSurface} ${primaryText}`
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{s.ambientPlaying ? 'सक्रिय' : 'चलाएँ'}</span>
                </button>
              </div>

              <div className="space-y-4">
                {[
                  {
                    key: 'raga' as const,
                    label: `संध्या राग व तानपूरा (${RAGA_PRESETS[s.selectedPrayer.recommendedRaga].nameHi})`,
                    Icon: Music2,
                  },
                  { key: 'rain' as const, label: 'हल्की संध्या वर्षा', Icon: CloudRain },
                  { key: 'river' as const, label: 'शांत नदी प्रवाह', Icon: Waves },
                  { key: 'bells' as const, label: 'ध्यान घंटी व सिंगिंग बाउल', Icon: Bell },
                ].map(({ key, label, Icon }) => {
                  const pct = Math.round(s.ambientLevels[key] * 100);
                  return (
                    <label key={key} className="block space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-ui-hi">
                        <span className={`inline-flex items-center gap-2 ${primaryText}`}>
                          <Icon className={`w-3.5 h-3.5 ${accentText}`} aria-hidden="true" />
                          <span>{label}</span>
                        </span>
                        <span className={`tabular-nums ${mutedText}`}>{pct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={s.ambientLevels[key]}
                        aria-label={label}
                        onChange={(e) => s.updateAmbientChannel(key, Number(e.target.value))}
                        className={`w-full cursor-pointer ${isDusk ? 'accent-[#D97706]' : 'accent-[#9A3412]'}`}
                      />
                    </label>
                  );
                })}
              </div>
            </section>

            {/* 2. 4-7-8 Guided Breathing Ritual */}
            <section className={`rounded-2xl border p-6 space-y-5 ${surfaceCard}`}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className={`font-display-hi text-xl ${primaryText}`}>
                    ४-७-८ श्वास-प्राणायाम
                  </h3>
                  <p className={`text-xs font-ui-hi mt-0.5 ${mutedText}`}>
                    ४ सेकंड पूरक · ७ सेकंड कुंभक · ८ सेकंड रेचक
                  </p>
                </div>
                <span className={`text-xs font-ui-hi tabular-nums ${accentText}`}>
                  चक्र: {s.breathCycles}
                </span>
              </div>

              <div className="flex flex-col items-center py-3 space-y-4">
                <div
                  className={`w-36 h-36 rounded-full border-2 flex flex-col items-center justify-center transition-transform duration-1000 ease-out ${
                    isDusk
                      ? 'border-[#D97706]/70 bg-[#22293C]'
                      : 'border-[#9A3412]/60 bg-[#EFE6D6]'
                  }`}
                  style={{
                    transform: `scale(${breathScale})`,
                    opacity: s.breathActive ? 1 : 0.88,
                  }}
                >
                  <span className={`font-display-hi text-3xl tabular-nums ${primaryText}`}>
                    {s.breathSecLeft}
                  </span>
                  <span className={`text-[11px] font-ui-hi mt-0.5 ${accentText}`}>
                    {PHASE_LABEL_HI[s.breathPhase].title}
                  </span>
                </div>

                <p className={`text-xs font-ui-hi text-center ${secondaryText}`}>
                  {s.breathActive
                    ? PHASE_LABEL_HI[s.breathPhase].cue
                    : 'आराम से बैठकर गहरी साँस आरंभ करें'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={s.toggleBreathing}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-ui-hi rounded-lg transition-colors whitespace-nowrap ${primaryBtn}`}
                  >
                    <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{s.breathActive ? 'श्वास रोकें' : 'श्वास आरंभ करें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={s.resetBreathing}
                    aria-label="श्वास चक्र रीसेट करें"
                    className={`p-2.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border ${subSurface} ${primaryText}`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => s.setBreathCueEnabled(!s.breathCueEnabled)}
                  className={`px-3 py-2 min-h-[40px] text-[11px] font-ui-hi rounded-lg border transition-colors whitespace-nowrap ${
                    s.breathCueEnabled
                      ? `${subSurface} ${accentText} font-medium`
                      : `${surfaceCard} ${mutedText}`
                  }`}
                >
                  घंटी संकेत: {s.breathCueEnabled ? 'चालू' : 'बंद'}
                </button>
              </div>
            </section>

            {/* 3. Auto-Fade Sleep Timer */}
            <section className={`rounded-2xl border p-6 space-y-4 ${surfaceCard}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Timer className={`w-4 h-4 ${accentText}`} aria-hidden="true" />
                  <h3 className={`font-display-hi text-xl ${primaryText}`}>
                    स्लीप टाइमर
                  </h3>
                </div>
                {s.sleepTotalMinutes > 0 && (
                  <span className={`font-display-hi text-xl tabular-nums ${accentText}`}>
                    {formatCountdown(s.sleepSecondsLeft)}
                  </span>
                )}
              </div>

              <p className={`text-xs font-ui-hi leading-relaxed ${mutedText}`}>
                समय पूरा होने पर अंतिम ८ सेकंड में स्वर व प्रकृति संगीत अपने-आप धीमा होकर बंद हो जाएगा।
              </p>

              <div className={`grid grid-cols-4 gap-1.5 p-1 rounded-lg border ${subSurface}`}>
                {SLEEP_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => s.selectSleepTimer(mins)}
                    className={`py-2 min-h-[40px] text-xs font-ui-hi tabular-nums rounded-md transition-colors whitespace-nowrap ${
                      s.sleepTotalMinutes === mins ? tabActive : tabInactive
                    }`}
                  >
                    {mins === 0 ? 'बंद' : `${mins} मि.`}
                  </button>
                ))}
              </div>

              {s.sleepFadingOut && (
                <p className={`text-xs font-ui-hi ${accentText}`}>
                  ध्वनि धीरे-धीरे शांत हो रही है… शुभ रात्रि।
                </p>
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};
