import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RAGA_PRESETS } from '../data/ragaPresets';
import { fetchMusicalArrangementPlan } from '../services/poetryService';
import {
  MusicalArrangementPlan,
  MusicalInstrument,
  Poem,
  RagaKey,
} from '../types/poetry';
import { RagaAudioEngine, renderRagaCompositionWav } from '../utils/ragaAudioEngine';
import { RecitationEngine, RecitationStatus, VoicePreset } from './useVoiceRecitation';

export type MusicalPlayMode = 'laySur' | 'ragaTune' | 'voice';

export function useMusicalRecitation(poem: Poem) {
  const [mode, setMode] = useState<MusicalPlayMode>('laySur');
  const [status, setStatus] = useState<RecitationStatus>('idle');
  const [engine, setEngine] = useState<RecitationEngine>(null);
  const [analyzingPlan, setAnalyzingPlan] = useState<boolean>(false);
  const [plan, setPlan] = useState<MusicalArrangementPlan | null>(null);

  const [selectedRaga, setSelectedRaga] = useState<RagaKey>('yaman');
  const [selectedInstrument, setSelectedInstrument] = useState<MusicalInstrument>('bansuri');
  const [voicePreset, setVoicePreset] = useState<VoicePreset>('Kore');
  const [musicVolume, setMusicVolume] = useState<number>(0.42);
  const [rate, setRate] = useState<number>(1.0);

  const [activeLineIndex, setActiveLineIndex] = useState<number>(-1);
  const [activeSwara, setActiveSwara] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [exportingWav, setExportingWav] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ragaEngineRef = useRef<RagaAudioEngine | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const planCacheRef = useRef<Map<string, MusicalArrangementPlan>>(new Map());

  const userOverrodeRagaRef = useRef<boolean>(false);
  const userOverrodeInstrumentRef = useRef<boolean>(false);
  const userOverrodeVoiceRef = useRef<boolean>(false);
  const isBrowserPausedRef = useRef<boolean>(false);
  const rateRef = useRef<number>(1.0);
  const tuneTimerRef = useRef<number | null>(null);
  const tuneStartMsRef = useRef<number>(0);
  const tuneDurationMs = 24000;

  if (!ragaEngineRef.current && typeof window !== 'undefined') {
    ragaEngineRef.current = new RagaAudioEngine();
  }

  const activeMelody = useMemo(() => {
    if (plan && plan.ragaKey === selectedRaga && plan.sargamMelody.length > 0) {
      return plan.sargamMelody;
    }
    return RAGA_PRESETS[selectedRaga].defaultBandish;
  }, [plan, selectedRaga]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (tuneTimerRef.current !== null) {
      window.clearInterval(tuneTimerRef.current);
      tuneTimerRef.current = null;
    }
    ragaEngineRef.current?.stop();
    isBrowserPausedRef.current = false;
    setActiveLineIndex(-1);
    setActiveSwara('');
    setProgress(0);
    setStatus('idle');
    setErrorMessage('');
  }, []);

  // Reset per poem cleanly
  useEffect(() => {
    stop();
    userOverrodeRagaRef.current = false;
    userOverrodeInstrumentRef.current = false;
    userOverrodeVoiceRef.current = false;

    const cached = planCacheRef.current.get(poem.id) || null;
    setPlan(cached);
    if (cached) {
      setSelectedRaga(cached.ragaKey);
      setSelectedInstrument(cached.instrument);
      setVoicePreset(cached.voiceName);
    } else {
      setSelectedRaga('yaman');
      setSelectedInstrument('bansuri');
      setVoicePreset('Kore');
    }

    return () => {
      stop();
    };
  }, [poem.id, stop]);

  // Keep live audio rate + Raga engine parameters synced in real time
  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
    ragaEngineRef.current?.updateConfig({
      ragaKey: selectedRaga,
      instrument: selectedInstrument,
      musicVolume,
      rate,
      sargamMelody: activeMelody,
    });
  }, [activeMelody, musicVolume, rate, selectedInstrument, selectedRaga]);

  const ensureMusicalPlan = useCallback(async (): Promise<MusicalArrangementPlan> => {
    const existing = planCacheRef.current.get(poem.id);
    if (existing) {
      setPlan(existing);
      return existing;
    }
    setAnalyzingPlan(true);
    try {
      const resolved = await fetchMusicalArrangementPlan(poem);
      planCacheRef.current.set(poem.id, resolved);
      setPlan(resolved);

      if (!userOverrodeRagaRef.current) {
        setSelectedRaga(resolved.ragaKey);
      }
      if (!userOverrodeInstrumentRef.current) {
        setSelectedInstrument(resolved.instrument);
      }
      if (!userOverrodeVoiceRef.current) {
        setVoicePreset(resolved.voiceName);
      }
      return resolved;
    } finally {
      setAnalyzingPlan(false);
    }
  }, [poem]);

  const startRagaEngineForPlan = useCallback(
    async (
      resolvedPlan: MusicalArrangementPlan,
      ragaOverride: RagaKey,
      instOverride: MusicalInstrument,
      ducked: boolean
    ) => {
      const preset = RAGA_PRESETS[ragaOverride];
      const melody =
        resolvedPlan.ragaKey === ragaOverride && resolvedPlan.sargamMelody.length > 0
          ? resolvedPlan.sargamMelody
          : preset.defaultBandish;

      await ragaEngineRef.current?.start({
        ragaKey: ragaOverride,
        instrument: instOverride,
        taal: resolvedPlan.taal || preset.defaultTaal,
        tempoBpm: resolvedPlan.tempoBpm || preset.defaultTempoBpm,
        sargamMelody: melody,
        musicVolume,
        rate: rateRef.current,
        ducked,
        onSwaraChange: (_token, labelHi) => setActiveSwara(labelHi),
      });
    },
    [musicVolume]
  );

  const speakWithBrowserFallback = useCallback(
    (spokenLines: string[], totalOriginalLines: number, voiceForSpeech: VoicePreset, keepMusic: boolean) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (!keepMusic) {
          setStatus('error');
          setErrorMessage('इस ब्राउज़र में हिंदी ध्वनि वाचन उपलब्ध नहीं है।');
        }
        return;
      }

      const cleanLines = spokenLines.map((l) => l.trim()).filter(Boolean);
      if (cleanLines.length === 0) return;

      window.speechSynthesis.cancel();
      isBrowserPausedRef.current = false;
      setEngine('browser');
      setStatus('playing');
      setErrorMessage('');

      const voices = window.speechSynthesis.getVoices();
      const hindiVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
        voices.find((v) => v.lang.toLowerCase().includes('in'));

      const speakAt = (idx: number) => {
        if (idx >= cleanLines.length) {
          if (keepMusic) {
            ragaEngineRef.current?.setDucking(false);
            window.setTimeout(() => {
              stop();
            }, 1300);
          } else {
            stop();
          }
          return;
        }

        const mappedOriginal = Math.min(
          Math.max(0, totalOriginalLines - 1),
          Math.floor((idx / cleanLines.length) * totalOriginalLines)
        );
        setActiveLineIndex(mappedOriginal);
        setProgress((idx + 1) / cleanLines.length);

        const utterance = new SpeechSynthesisUtterance(cleanLines[idx]);
        utterance.lang = 'hi-IN';
        if (hindiVoice) utterance.voice = hindiVoice;
        utterance.rate = Math.max(0.75, Math.min(1.25, rateRef.current * 0.9));
        utterance.pitch = voiceForSpeech === 'Charon' ? 0.9 : 1.02;

        utterance.onend = () => {
          if (!isBrowserPausedRef.current) {
            speakAt(idx + 1);
          }
        };
        utterance.onerror = () => {
          stop();
        };

        window.speechSynthesis.speak(utterance);
      };

      speakAt(0);
    },
    [stop]
  );

  const play = useCallback(async () => {
    setErrorMessage('');

    // Resume from pause
    if (status === 'paused') {
      if (mode === 'ragaTune') {
        await ragaEngineRef.current?.resume();
        setStatus('playing');
        return;
      }
      if (mode === 'laySur') {
        await ragaEngineRef.current?.resume();
      }
      if (engine === 'gemini' && audioRef.current) {
        try {
          await audioRef.current.play();
          setStatus('playing');
          return;
        } catch {
          // fall through to fresh playback
        }
      }
      if (engine === 'browser' && 'speechSynthesis' in window) {
        isBrowserPausedRef.current = false;
        window.speechSynthesis.resume();
        setStatus('playing');
        return;
      }
    }

    const originalLines = poem.lines.map((l) => l.trim()).filter(Boolean);
    if (originalLines.length === 0) return;

    // Mode: Pure AI Raga Instrumental Tune
    if (mode === 'ragaTune') {
      setStatus('loading');
      try {
        const resolvedPlan = await ensureMusicalPlan();
        const ragaToUse = userOverrodeRagaRef.current ? selectedRaga : resolvedPlan.ragaKey;
        const instToUse = userOverrodeInstrumentRef.current
          ? selectedInstrument
          : resolvedPlan.instrument === 'tanpura'
            ? 'bansuri'
            : resolvedPlan.instrument;
        if (!userOverrodeInstrumentRef.current && resolvedPlan.instrument === 'tanpura') {
          setSelectedInstrument('bansuri');
        }

        await startRagaEngineForPlan(resolvedPlan, ragaToUse, instToUse, false);
        setEngine(null);
        setStatus('playing');
        setActiveLineIndex(-1);
        tuneStartMsRef.current = Date.now();
        if (tuneTimerRef.current !== null) {
          window.clearInterval(tuneTimerRef.current);
        }
        tuneTimerRef.current = window.setInterval(() => {
          const elapsed = Date.now() - tuneStartMsRef.current;
          const ratio = Math.min(1, elapsed / tuneDurationMs);
          setProgress(ratio);
          if (ratio >= 1) {
            stop();
          }
        }, 120);
      } catch (err) {
        setStatus('error');
        setErrorMessage(err instanceof Error ? err.message : 'राग धुन तैयार नहीं हो सकी।');
      }
      return;
    }

    // Modes: 'laySur' (AI musical recitation) or 'voice' (plain voice)
    setStatus('loading');
    let resolvedPlan: MusicalArrangementPlan | null = plan;
    let ragaForPlay = selectedRaga;
    let instForPlay = selectedInstrument;
    let voiceForPlay = voicePreset;

    if (mode === 'laySur') {
      try {
        resolvedPlan = await ensureMusicalPlan();
        if (!userOverrodeRagaRef.current) ragaForPlay = resolvedPlan.ragaKey;
        if (!userOverrodeInstrumentRef.current) instForPlay = resolvedPlan.instrument;
        if (!userOverrodeVoiceRef.current) voiceForPlay = resolvedPlan.voiceName;
      } catch {
        resolvedPlan = null;
      }
    }

    const spokenLines =
      mode === 'laySur' && resolvedPlan && resolvedPlan.cadenceLines.length > 0
        ? resolvedPlan.cadenceLines
        : originalLines;

    const fullKey = `${poem.id}:${mode}:${voiceForPlay}:${resolvedPlan?.speechStyle || 'plain'}`;
    const cachedUrl = blobUrlCacheRef.current.get(fullKey);

    const startSpokenAudio = async (url: string) => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(url);
      audio.playbackRate = rateRef.current;
      audioRef.current = audio;

      if (mode === 'laySur' && resolvedPlan) {
        await startRagaEngineForPlan(resolvedPlan, ragaForPlay, instForPlay, true);
      }

      audio.ontimeupdate = () => {
        if (audio.duration > 0) {
          const ratio = Math.min(1, audio.currentTime / audio.duration);
          setProgress(ratio);
          const estimatedLine = Math.min(
            originalLines.length - 1,
            Math.floor(ratio * originalLines.length)
          );
          setActiveLineIndex(estimatedLine);
        }
      };

      audio.onended = () => {
        if (mode === 'laySur') {
          ragaEngineRef.current?.setDucking(false);
          window.setTimeout(() => {
            stop();
          }, 1300);
        } else {
          stop();
        }
      };

      audio.onerror = () => {
        if (mode === 'laySur' && resolvedPlan) {
          void startRagaEngineForPlan(resolvedPlan, ragaForPlay, instForPlay, true);
        }
        speakWithBrowserFallback(spokenLines, originalLines.length, voiceForPlay, mode === 'laySur');
      };

      setEngine('gemini');
      setStatus('playing');
      await audio.play();
    };

    if (cachedUrl) {
      await startSpokenAudio(cachedUrl);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (mode === 'laySur' && resolvedPlan) {
        await startRagaEngineForPlan(resolvedPlan, ragaForPlay, instForPlay, true);
      }
      speakWithBrowserFallback(spokenLines, originalLines.length, voiceForPlay, mode === 'laySur');
      return;
    }

    try {
      const intro = `${poem.title}, ${poem.poetName}।\n`;
      const spokenText = `${intro}${spokenLines.join('\n')}`.slice(0, 2600);

      const res = await fetch('/api/audio/recite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenText,
          kind: 'poem',
          voiceName: voiceForPlay,
          speechStyle: mode === 'laySur' ? resolvedPlan?.speechStyle : undefined,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        if (mode === 'laySur' && resolvedPlan) {
          await startRagaEngineForPlan(resolvedPlan, ragaForPlay, instForPlay, true);
        }
        speakWithBrowserFallback(spokenLines, originalLines.length, voiceForPlay, mode === 'laySur');
        return;
      }

      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) {
        if (mode === 'laySur' && resolvedPlan) {
          await startRagaEngineForPlan(resolvedPlan, ragaForPlay, instForPlay, true);
        }
        speakWithBrowserFallback(spokenLines, originalLines.length, voiceForPlay, mode === 'laySur');
        return;
      }

      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const blobUrl = URL.createObjectURL(blob);
      blobUrlCacheRef.current.set(fullKey, blobUrl);
      await startSpokenAudio(blobUrl);
    } catch {
      if (mode === 'laySur' && resolvedPlan) {
        await startRagaEngineForPlan(resolvedPlan, ragaForPlay, instForPlay, true);
      }
      speakWithBrowserFallback(spokenLines, originalLines.length, voiceForPlay, mode === 'laySur');
    }
  }, [
    engine,
    ensureMusicalPlan,
    mode,
    plan,
    poem.id,
    poem.lines,
    poem.poetName,
    poem.title,
    selectedInstrument,
    selectedRaga,
    speakWithBrowserFallback,
    startRagaEngineForPlan,
    status,
    stop,
    voicePreset,
  ]);

  const pause = useCallback(async () => {
    if (mode === 'laySur' || mode === 'ragaTune') {
      await ragaEngineRef.current?.pause();
    }
    if (mode === 'ragaTune') {
      if (tuneTimerRef.current !== null) {
        window.clearInterval(tuneTimerRef.current);
        tuneTimerRef.current = null;
      }
      setStatus('paused');
      return;
    }
    if (engine === 'gemini' && audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
    } else if (engine === 'browser' && 'speechSynthesis' in window) {
      isBrowserPausedRef.current = true;
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  }, [engine, mode]);

  const togglePlayPause = useCallback(() => {
    if (status === 'playing') {
      void pause();
    } else if (status !== 'loading') {
      void play();
    }
  }, [pause, play, status]);

  const changeMode = useCallback(
    (nextMode: MusicalPlayMode) => {
      if (nextMode === mode) return;
      stop();
      setMode(nextMode);
    },
    [mode, stop]
  );

  const changeRaga = useCallback((nextRaga: RagaKey) => {
    userOverrodeRagaRef.current = true;
    setSelectedRaga(nextRaga);
  }, []);

  const changeInstrument = useCallback((nextInst: MusicalInstrument) => {
    userOverrodeInstrumentRef.current = true;
    setSelectedInstrument(nextInst);
  }, []);

  const changeVoice = useCallback(
    (nextVoice: VoicePreset) => {
      if (nextVoice === voicePreset) return;
      userOverrodeVoiceRef.current = true;
      stop();
      setVoicePreset(nextVoice);
    },
    [stop, voicePreset]
  );

  const exportWav = useCallback(async () => {
    setExportingWav(true);
    setErrorMessage('');
    try {
      const resolved = await ensureMusicalPlan();
      const ragaToUse = userOverrodeRagaRef.current ? selectedRaga : resolved.ragaKey;
      const instToUse = userOverrodeInstrumentRef.current
        ? selectedInstrument
        : resolved.instrument === 'tanpura'
          ? 'bansuri'
          : resolved.instrument;
      const melody =
        resolved.ragaKey === ragaToUse && resolved.sargamMelody.length > 0
          ? resolved.sargamMelody
          : RAGA_PRESETS[ragaToUse].defaultBandish;

      const wavBlob = await renderRagaCompositionWav({
        ragaKey: ragaToUse,
        instrument: instToUse,
        taal: resolved.taal || RAGA_PRESETS[ragaToUse].defaultTaal,
        tempoBpm: resolved.tempoBpm || RAGA_PRESETS[ragaToUse].defaultTempoBpm,
        sargamMelody: melody,
        rate,
      });

      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      const safeTitle = poem.title.trim().replace(/\s+/g, '-').slice(0, 32) || 'kavita';
      a.href = url;
      a.download = `${safeTitle}-${ragaToUse}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch {
      setErrorMessage('राग धुन डाउनलोड तैयार करने में समस्या आई।');
    } finally {
      setExportingWav(false);
    }
  }, [ensureMusicalPlan, poem.title, rate, selectedInstrument, selectedRaga]);

  useEffect(() => {
    const urls = blobUrlCacheRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  return {
    mode,
    changeMode,
    status,
    engine,
    analyzingPlan,
    plan,
    selectedRaga,
    changeRaga,
    selectedInstrument,
    changeInstrument,
    voicePreset,
    changeVoice,
    musicVolume,
    setMusicVolume,
    rate,
    setRate,
    activeLineIndex,
    activeSwara,
    progress,
    errorMessage,
    exportingWav,
    togglePlayPause,
    stop,
    exportWav,
    ensureMusicalPlan,
  };
}
