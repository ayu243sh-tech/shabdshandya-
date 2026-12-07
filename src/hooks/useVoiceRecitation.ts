import { useCallback, useEffect, useRef, useState } from 'react';

export type RecitationStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type RecitationEngine = 'gemini' | 'browser' | null;
export type VoicePreset = 'Kore' | 'Charon';

interface UseVoiceRecitationOptions {
  cacheKey: string;
  lines: string[];
  title?: string;
  author?: string;
  kind?: 'poem' | 'story';
}

export function useVoiceRecitation({
  cacheKey,
  lines,
  title,
  author,
  kind = 'poem',
}: UseVoiceRecitationOptions) {
  const [status, setStatus] = useState<RecitationStatus>('idle');
  const [engine, setEngine] = useState<RecitationEngine>(null);
  const [rate, setRate] = useState<number>(1.0);
  const [voicePreset, setVoicePreset] = useState<VoicePreset>('Kore');
  const [activeLineIndex, setActiveLineIndex] = useState<number>(-1);
  const [progress, setProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const speechIndexRef = useRef<number>(0);
  const isBrowserPausedRef = useRef<boolean>(false);
  const rateRef = useRef<number>(1.0);

  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, [rate]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    isBrowserPausedRef.current = false;
    speechIndexRef.current = 0;
    setActiveLineIndex(-1);
    setProgress(0);
    setStatus('idle');
    setErrorMessage('');
  }, []);

  // Stop playback cleanly whenever the item changes or component unmounts
  useEffect(() => {
    stop();
    return () => {
      stop();
    };
  }, [cacheKey, stop]);

  const speakWithBrowserFallback = useCallback(
    (startIndex = 0) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setStatus('error');
        setErrorMessage('इस ब्राउज़र में हिंदी ध्वनि वाचन उपलब्ध नहीं है।');
        return;
      }

      const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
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
          setStatus('idle');
          setActiveLineIndex(-1);
          setProgress(1);
          speechIndexRef.current = 0;
          return;
        }
        speechIndexRef.current = idx;
        setActiveLineIndex(idx);
        setProgress((idx + 1) / cleanLines.length);

        const utterance = new SpeechSynthesisUtterance(cleanLines[idx]);
        utterance.lang = 'hi-IN';
        if (hindiVoice) utterance.voice = hindiVoice;
        utterance.rate = Math.max(0.75, Math.min(1.25, rateRef.current * 0.92));
        utterance.pitch = voicePreset === 'Charon' ? 0.9 : 1.02;

        utterance.onend = () => {
          if (!isBrowserPausedRef.current) {
            speakAt(idx + 1);
          }
        };
        utterance.onerror = () => {
          setStatus('idle');
          setActiveLineIndex(-1);
        };

        window.speechSynthesis.speak(utterance);
      };

      speakAt(startIndex);
    },
    [lines, voicePreset]
  );

  const play = useCallback(async () => {
    setErrorMessage('');

    // Resume existing paused HTMLAudioElement
    if (status === 'paused' && engine === 'gemini' && audioRef.current) {
      try {
        await audioRef.current.play();
        setStatus('playing');
        return;
      } catch {
        // Continue to fresh playback
      }
    }

    // Resume browser speech synthesis
    if (status === 'paused' && engine === 'browser' && 'speechSynthesis' in window) {
      isBrowserPausedRef.current = false;
      window.speechSynthesis.resume();
      setStatus('playing');
      return;
    }

    const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
    if (cleanLines.length === 0) return;

    const fullKey = `${cacheKey}:${voicePreset}`;
    const cachedUrl = blobUrlCacheRef.current.get(fullKey);

    const playAudioUrl = async (url: string) => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(url);
      audio.playbackRate = rateRef.current;
      audioRef.current = audio;

      audio.ontimeupdate = () => {
        if (audio.duration > 0) {
          const ratio = Math.min(1, audio.currentTime / audio.duration);
          setProgress(ratio);
          const estimatedLine = Math.min(
            cleanLines.length - 1,
            Math.floor(ratio * cleanLines.length)
          );
          setActiveLineIndex(estimatedLine);
        }
      };

      audio.onended = () => {
        setStatus('idle');
        setActiveLineIndex(-1);
        setProgress(0);
      };

      audio.onerror = () => {
        speakWithBrowserFallback(0);
      };

      setEngine('gemini');
      setStatus('playing');
      await audio.play();
    };

    if (cachedUrl) {
      await playAudioUrl(cachedUrl);
      return;
    }

    // Try Gemini TTS endpoint when online; degrade seamlessly to browser hi-IN TTS on static host/offline
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      speakWithBrowserFallback(0);
      return;
    }

    setStatus('loading');
    try {
      const intro =
        kind === 'poem' && title
          ? `${title}${author ? `, ${author}` : ''}।\n`
          : title
            ? `${title}।\n`
            : '';
      const spokenText = `${intro}${cleanLines.join('\n')}`.slice(0, 2600);

      const res = await fetch('/api/audio/recite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenText,
          kind,
          voiceName: voicePreset,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        speakWithBrowserFallback(0);
        return;
      }

      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) {
        speakWithBrowserFallback(0);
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
      await playAudioUrl(blobUrl);
    } catch {
      speakWithBrowserFallback(0);
    }
  }, [author, cacheKey, engine, kind, lines, speakWithBrowserFallback, status, title, voicePreset]);

  const pause = useCallback(() => {
    if (engine === 'gemini' && audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
    } else if (engine === 'browser' && 'speechSynthesis' in window) {
      isBrowserPausedRef.current = true;
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  }, [engine]);

  const togglePlayPause = useCallback(() => {
    if (status === 'playing') {
      pause();
    } else if (status !== 'loading') {
      void play();
    }
  }, [pause, play, status]);

  const changeVoice = useCallback(
    (nextVoice: VoicePreset) => {
      if (nextVoice === voicePreset) return;
      stop();
      setVoicePreset(nextVoice);
    },
    [stop, voicePreset]
  );

  useEffect(() => {
    const urls = blobUrlCacheRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  return {
    status,
    engine,
    rate,
    setRate,
    voicePreset,
    changeVoice,
    activeLineIndex,
    progress,
    errorMessage,
    togglePlayPause,
    stop,
  };
}
