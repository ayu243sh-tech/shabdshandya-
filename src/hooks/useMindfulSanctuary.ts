import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CURATED_PRAYERS } from '../data/curatedPrayers';
import { fetchEveningReflection } from '../services/poetryService';
import {
  EveningReflectionResult,
  PrayerTraditionKey,
  SacredPrayer,
} from '../types/poetry';
import {
  AmbientMixerLevels,
  SanctuarySoundscapeEngine,
} from '../utils/sanctuaryAudioEngine';
import { RecitationEngine, RecitationStatus, VoicePreset } from './useVoiceRecitation';

export type SanctuaryTheme = 'parchment' | 'dusk';
export type TraditionFilter = 'all' | PrayerTraditionKey | 'ambientOnly';
export type BreathingPhase = 'inhale' | 'hold' | 'exhale';

const PHASE_DURATIONS: Record<BreathingPhase, number> = {
  inhale: 4,
  hold: 7,
  exhale: 8,
};

const NEXT_PHASE: Record<BreathingPhase, BreathingPhase> = {
  inhale: 'hold',
  hold: 'exhale',
  exhale: 'inhale',
};

export function useMindfulSanctuary(userUid?: string) {
  const storageScope = userUid || 'guest';

  const [theme, setTheme] = useState<SanctuaryTheme>(() => {
    try {
      const saved = localStorage.getItem(`shabdsandhya_dusk_${storageScope}`);
      return saved === 'dusk' ? 'dusk' : 'parchment';
    } catch {
      return 'parchment';
    }
  });

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`shabdsandhya_saved_prayers_${storageScope}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [traditionFilter, setTraditionFilter] = useState<TraditionFilter>('all');
  const [selectedPrayerId, setSelectedPrayerId] = useState<string>(CURATED_PRAYERS[0].id);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState<boolean>(false);

  // Voice narration state
  const [voiceStatus, setVoiceStatus] = useState<RecitationStatus>('idle');
  const [voiceEngine, setVoiceEngine] = useState<RecitationEngine>(null);
  const [voicePreset, setVoicePreset] = useState<VoicePreset>(CURATED_PRAYERS[0].recommendedVoice);
  const [rate, setRate] = useState<number>(0.92);
  const [activeVerseIndex, setActiveVerseIndex] = useState<number>(-1);
  const [voiceProgress, setVoiceProgress] = useState<number>(0);
  const [voiceError, setVoiceError] = useState<string>('');

  // Ambient Nature + Raga soundscape mixer state
  const [ambientPlaying, setAmbientPlaying] = useState<boolean>(false);
  const [ambientLevels, setAmbientLevels] = useState<AmbientMixerLevels>({
    raga: 0.36,
    rain: 0.28,
    river: 0.0,
    bells: 0.22,
  });

  // 4-7-8 Breathing Visualizer State
  const [breathActive, setBreathActive] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<BreathingPhase>('inhale');
  const [breathSecLeft, setBreathSecLeft] = useState<number>(PHASE_DURATIONS.inhale);
  const [breathCycles, setBreathCycles] = useState<number>(0);
  const [breathCueEnabled, setBreathCueEnabled] = useState<boolean>(true);

  // Auto-Fade Sleep Timer State
  const [sleepTotalMinutes, setSleepTotalMinutes] = useState<0 | 10 | 20 | 30>(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number>(0);
  const [sleepCompletedNotice, setSleepCompletedNotice] = useState<boolean>(false);

  // AI Evening Contemplation Note State
  const [feelingInput, setFeelingInput] = useState<string>('');
  const [reflection, setReflection] = useState<EveningReflectionResult | null>(null);
  const [loadingReflection, setLoadingReflection] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const soundscapeRef = useRef<SanctuarySoundscapeEngine | null>(null);
  const blobCacheRef = useRef<Map<string, string>>(new Map());
  const isBrowserPausedRef = useRef<boolean>(false);
  const rateRef = useRef<number>(rate);
  const sleepFadeRef = useRef<number>(1.0);
  const ambientPlayingRef = useRef<boolean>(false);

  if (!soundscapeRef.current && typeof window !== 'undefined') {
    soundscapeRef.current = new SanctuarySoundscapeEngine();
  }

  useEffect(() => {
    ambientPlayingRef.current = ambientPlaying;
  }, [ambientPlaying]);

  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, [rate]);

  // Persist theme + favorites per user scope
  useEffect(() => {
    try {
      localStorage.setItem(`shabdsandhya_dusk_${storageScope}`, theme);
    } catch {
      // ignore storage quota errors
    }
  }, [storageScope, theme]);

  useEffect(() => {
    try {
      localStorage.setItem(
        `shabdsandhya_saved_prayers_${storageScope}`,
        JSON.stringify(favoriteIds)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [favoriteIds, storageScope]);

  const selectedPrayer: SacredPrayer = useMemo(() => {
    return (
      CURATED_PRAYERS.find((p) => p.id === selectedPrayerId) || CURATED_PRAYERS[0]
    );
  }, [selectedPrayerId]);

  const filteredPrayers = useMemo(() => {
    return CURATED_PRAYERS.filter((p) => {
      if (showFavoritesOnly && !favoriteIds.includes(p.id)) return false;
      if (traditionFilter !== 'all' && traditionFilter !== 'ambientOnly') {
        if (p.tradition !== traditionFilter) return false;
      }
      return true;
    });
  }, [favoriteIds, showFavoritesOnly, traditionFilter]);

  const stopVoiceOnly = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isBrowserPausedRef.current = false;
    setActiveVerseIndex(-1);
    setVoiceProgress(0);
    setVoiceStatus('idle');
    setVoiceError('');
    soundscapeRef.current?.setDucking(false);
  }, []);

  const stopAllAudio = useCallback(() => {
    stopVoiceOnly();
    soundscapeRef.current?.stop();
    setAmbientPlaying(false);
  }, [stopVoiceOnly]);

  // Cleanup on unmount
  useEffect(() => {
    const urls = blobCacheRef.current;
    return () => {
      stopAllAudio();
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, [stopAllAudio]);

  const selectPrayer = useCallback(
    (prayer: SacredPrayer) => {
      if (prayer.id === selectedPrayer.id) return;
      stopVoiceOnly();
      setSelectedPrayerId(prayer.id);
      setVoicePreset(prayer.recommendedVoice);
      setReflection(null);
      if (ambientPlayingRef.current) {
        void soundscapeRef.current?.updateLevels(ambientLevels, prayer.recommendedRaga);
      }
    },
    [ambientLevels, selectedPrayer.id, stopVoiceOnly]
  );

  const toggleAmbient = useCallback(async () => {
    if (ambientPlaying) {
      soundscapeRef.current?.stop();
      setAmbientPlaying(false);
      return;
    }
    setSleepCompletedNotice(false);
    await soundscapeRef.current?.start(
      ambientLevels,
      selectedPrayer.recommendedRaga,
      voiceStatus === 'playing'
    );
    soundscapeRef.current?.setSleepFadeMultiplier(sleepFadeRef.current);
    setAmbientPlaying(true);
  }, [ambientLevels, ambientPlaying, selectedPrayer.recommendedRaga, voiceStatus]);

  const updateAmbientChannel = useCallback(
    (channel: keyof AmbientMixerLevels, value: number) => {
      const next = { ...ambientLevels, [channel]: value };
      setAmbientLevels(next);
      if (!ambientPlaying && value > 0.02) {
        setSleepCompletedNotice(false);
        void soundscapeRef.current?.start(
          next,
          selectedPrayer.recommendedRaga,
          voiceStatus === 'playing'
        );
        setAmbientPlaying(true);
      } else if (ambientPlaying) {
        void soundscapeRef.current?.updateLevels(next, selectedPrayer.recommendedRaga);
      }
    },
    [ambientLevels, ambientPlaying, selectedPrayer.recommendedRaga, voiceStatus]
  );

  const speakWithBrowserFallback = useCallback(
    (prayer: SacredPrayer, voiceChoice: VoicePreset) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setVoiceStatus('error');
        setVoiceError('इस ब्राउज़र में हिंदी ध्वनि वाचन उपलब्ध नहीं है।');
        return;
      }

      const verses = prayer.verses;
      if (verses.length === 0) return;

      window.speechSynthesis.cancel();
      isBrowserPausedRef.current = false;
      setVoiceEngine('browser');
      setVoiceStatus('playing');
      setVoiceError('');
      soundscapeRef.current?.setDucking(true);

      const voices = window.speechSynthesis.getVoices();
      const hindiVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
        voices.find((v) => v.lang.toLowerCase().includes('in'));

      const speakAt = (idx: number) => {
        if (idx >= verses.length) {
          stopVoiceOnly();
          return;
        }
        setActiveVerseIndex(idx);
        setVoiceProgress((idx + 1) / verses.length);

        const utterance = new SpeechSynthesisUtterance(verses[idx].original);
        utterance.lang = 'hi-IN';
        if (hindiVoice) utterance.voice = hindiVoice;
        utterance.rate = Math.max(0.7, Math.min(1.15, rateRef.current * 0.88));
        utterance.pitch = voiceChoice === 'Charon' ? 0.88 : 1.0;

        utterance.onend = () => {
          if (!isBrowserPausedRef.current) {
            speakAt(idx + 1);
          }
        };
        utterance.onerror = () => {
          stopVoiceOnly();
        };
        window.speechSynthesis.speak(utterance);
      };

      speakAt(0);
    },
    [stopVoiceOnly]
  );

  const playPrayer = useCallback(async () => {
    setVoiceError('');
    setSleepCompletedNotice(false);

    if (voiceStatus === 'paused') {
      if (voiceEngine === 'gemini' && audioRef.current) {
        await audioRef.current.play();
        soundscapeRef.current?.setDucking(true);
        setVoiceStatus('playing');
        return;
      }
      if (voiceEngine === 'browser' && 'speechSynthesis' in window) {
        isBrowserPausedRef.current = false;
        window.speechSynthesis.resume();
        soundscapeRef.current?.setDucking(true);
        setVoiceStatus('playing');
        return;
      }
    }

    const prayer = selectedPrayer;
    const hasAnyAmbient =
      ambientLevels.raga > 0.02 ||
      ambientLevels.rain > 0.02 ||
      ambientLevels.river > 0.02 ||
      ambientLevels.bells > 0.02;

    if (!ambientPlayingRef.current && hasAnyAmbient) {
      await soundscapeRef.current?.start(ambientLevels, prayer.recommendedRaga, true);
      setAmbientPlaying(true);
    } else {
      soundscapeRef.current?.setDucking(true);
    }

    const cacheKey = `${prayer.id}:${voicePreset}`;
    const cachedUrl = blobCacheRef.current.get(cacheKey);

    const startAudioUrl = async (url: string) => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(url);
      audio.playbackRate = rateRef.current;
      audio.volume = sleepFadeRef.current;
      audioRef.current = audio;

      audio.ontimeupdate = () => {
        if (audio.duration > 0) {
          const ratio = Math.min(1, audio.currentTime / audio.duration);
          setVoiceProgress(ratio);
          const idx = Math.min(
            prayer.verses.length - 1,
            Math.floor(ratio * prayer.verses.length)
          );
          setActiveVerseIndex(idx);
        }
      };

      audio.onended = () => {
        stopVoiceOnly();
      };

      audio.onerror = () => {
        speakWithBrowserFallback(prayer, voicePreset);
      };

      setVoiceEngine('gemini');
      setVoiceStatus('playing');
      await audio.play();
    };

    if (cachedUrl) {
      await startAudioUrl(cachedUrl);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      speakWithBrowserFallback(prayer, voicePreset);
      return;
    }

    setVoiceStatus('loading');
    try {
      const spokenBody = `${prayer.title}।\n${prayer.verses
        .map((v) => v.original)
        .join('\n')}`.slice(0, 2600);

      const res = await fetch('/api/audio/recite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenBody,
          kind: 'poem',
          voiceName: voicePreset,
          speechStyle: prayer.speechStyle,
        }),
      });

      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        speakWithBrowserFallback(prayer, voicePreset);
        return;
      }

      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) {
        speakWithBrowserFallback(prayer, voicePreset);
        return;
      }

      const bin = atob(data.audioBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const blobUrl = URL.createObjectURL(blob);
      blobCacheRef.current.set(cacheKey, blobUrl);
      await startAudioUrl(blobUrl);
    } catch {
      speakWithBrowserFallback(prayer, voicePreset);
    }
  }, [
    ambientLevels,
    selectedPrayer,
    speakWithBrowserFallback,
    stopVoiceOnly,
    voiceEngine,
    voicePreset,
    voiceStatus,
  ]);

  const pausePrayer = useCallback(() => {
    if (voiceEngine === 'gemini' && audioRef.current) {
      audioRef.current.pause();
      setVoiceStatus('paused');
    } else if (voiceEngine === 'browser' && 'speechSynthesis' in window) {
      isBrowserPausedRef.current = true;
      window.speechSynthesis.pause();
      setVoiceStatus('paused');
    }
    soundscapeRef.current?.setDucking(false);
  }, [voiceEngine]);

  const togglePrayerPlayback = useCallback(() => {
    if (voiceStatus === 'playing') {
      pausePrayer();
    } else if (voiceStatus !== 'loading') {
      void playPrayer();
    }
  }, [pausePrayer, playPrayer, voiceStatus]);

  // 4-7-8 Breathing Timer Tick
  useEffect(() => {
    if (!breathActive) return;
    const id = window.setInterval(() => {
      setBreathSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhase((currPhase) => {
          const next = NEXT_PHASE[currPhase];
          if (currPhase === 'exhale') {
            setBreathCycles((c) => c + 1);
          }
          if (breathCueEnabled) {
            const cueFreq = next === 'inhale' ? 320 : next === 'hold' ? 384 : 256;
            soundscapeRef.current?.playHarmonicBell(cueFreq, 0.18);
          }
          setBreathSecLeft(PHASE_DURATIONS[next]);
          return next;
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathActive, breathCueEnabled]);

  const toggleBreathing = useCallback(() => {
    setBreathActive((curr) => {
      const next = !curr;
      if (next) {
        setBreathPhase('inhale');
        setBreathSecLeft(PHASE_DURATIONS.inhale);
        if (breathCueEnabled) {
          soundscapeRef.current?.playHarmonicBell(320, 0.18);
        }
      }
      return next;
    });
  }, [breathCueEnabled]);

  const resetBreathing = useCallback(() => {
    setBreathActive(false);
    setBreathPhase('inhale');
    setBreathSecLeft(PHASE_DURATIONS.inhale);
    setBreathCycles(0);
  }, []);

  // Sleep Timer Countdown + Graceful 8s Fade-Out
  useEffect(() => {
    if (sleepTotalMinutes === 0 || sleepSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        const next = prev - 1;
        if (next <= 8 && next > 0) {
          const mult = Math.max(0.05, next / 8);
          sleepFadeRef.current = mult;
          soundscapeRef.current?.setSleepFadeMultiplier(mult);
          if (audioRef.current) {
            audioRef.current.volume = mult;
          }
        }
        if (next <= 0) {
          sleepFadeRef.current = 1.0;
          soundscapeRef.current?.setSleepFadeMultiplier(1.0);
          stopAllAudio();
          setSleepTotalMinutes(0);
          setSleepCompletedNotice(true);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepSecondsLeft, sleepTotalMinutes, stopAllAudio]);

  const selectSleepTimer = useCallback((minutes: 0 | 10 | 20 | 30) => {
    setSleepCompletedNotice(false);
    sleepFadeRef.current = 1.0;
    soundscapeRef.current?.setSleepFadeMultiplier(1.0);
    if (audioRef.current) {
      audioRef.current.volume = 1.0;
    }
    setSleepTotalMinutes(minutes);
    setSleepSecondsLeft(minutes * 60);
  }, []);

  const toggleFavorite = useCallback((prayerId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(prayerId) ? prev.filter((id) => id !== prayerId) : [...prev, prayerId]
    );
  }, []);

  const loadEveningReflection = useCallback(
    async (customFeeling?: string) => {
      setLoadingReflection(true);
      try {
        const result = await fetchEveningReflection(
          selectedPrayer,
          customFeeling ?? feelingInput
        );
        setReflection(result);
      } finally {
        setLoadingReflection(false);
      }
    },
    [feelingInput, selectedPrayer]
  );

  const changeVoice = useCallback(
    (nextVoice: VoicePreset) => {
      if (nextVoice === voicePreset) return;
      stopVoiceOnly();
      setVoicePreset(nextVoice);
    },
    [stopVoiceOnly, voicePreset]
  );

  return {
    theme,
    setTheme,
    traditionFilter,
    setTraditionFilter,
    showFavoritesOnly,
    setShowFavoritesOnly,
    favoriteIds,
    toggleFavorite,
    filteredPrayers,
    selectedPrayer,
    selectPrayer,
    voiceStatus,
    voiceEngine,
    voicePreset,
    setVoicePreset: changeVoice,
    rate,
    setRate,
    activeVerseIndex,
    voiceProgress,
    voiceError,
    togglePrayerPlayback,
    stopVoiceOnly,
    ambientPlaying,
    ambientLevels,
    toggleAmbient,
    updateAmbientChannel,
    stopAllAudio,
    breathActive,
    breathPhase,
    breathSecLeft,
    breathCycles,
    breathCueEnabled,
    setBreathCueEnabled,
    toggleBreathing,
    resetBreathing,
    sleepTotalMinutes,
    sleepSecondsLeft,
    sleepFadingOut: sleepTotalMinutes > 0 && sleepSecondsLeft <= 8 && sleepSecondsLeft > 0,
    sleepCompletedNotice,
    selectSleepTimer,
    feelingInput,
    setFeelingInput,
    reflection,
    loadingReflection,
    loadEveningReflection,
  };
}
