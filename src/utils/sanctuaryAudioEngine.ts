import { RAGA_PRESETS } from '../data/ragaPresets';
import { RagaKey } from '../types/poetry';
import { RagaAudioEngine } from './ragaAudioEngine';

export interface AmbientMixerLevels {
  raga: number;
  rain: number;
  river: number;
  bells: number;
}

function createPinkBrownNoiseBuffer(ctx: AudioContext, seconds = 5): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      out[i] = pink * 0.055;
    }
    // Smooth crossfade at loop seam so 5s noise loops seamlessly
    const fadeLen = Math.floor(sampleRate * 0.15);
    for (let i = 0; i < fadeLen; i++) {
      const w = i / fadeLen;
      const tailIdx = length - fadeLen + i;
      out[i] = out[i] * w + out[tailIdx] * (1 - w);
    }
  }
  return buffer;
}

function createSoftBellImpulse(ctx: AudioContext, seconds = 2.4): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2) * 0.32;
    }
  }
  return impulse;
}

export class SanctuarySoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private bellsGain: GainNode | null = null;
  private wetBus: GainNode | null = null;

  private noiseSources: AudioBufferSourceNode[] = [];
  private lfoOscs: OscillatorNode[] = [];
  private bellIntervalId: number | null = null;
  private bellStep = 0;

  private ragaEngine: RagaAudioEngine = new RagaAudioEngine();
  private ragaRunning = false;
  private natureRunning = false;

  private levels: AmbientMixerLevels = { raga: 0.35, rain: 0.25, river: 0, bells: 0.2 };
  private ragaKey: RagaKey = 'yaman';
  private ducked = false;
  private sleepFade = 1.0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.ratio.setValueAtTime(2.8, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.9, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const riverGain = ctx.createGain();
      riverGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const bellsGain = ctx.createGain();
      bellsGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const wetBus = ctx.createGain();
      wetBus.gain.setValueAtTime(0.45, ctx.currentTime);
      const convolver = ctx.createConvolver();
      convolver.buffer = createSoftBellImpulse(ctx, 2.5);

      rainGain.connect(masterGain);
      riverGain.connect(masterGain);
      bellsGain.connect(masterGain);
      bellsGain.connect(wetBus);
      wetBus.connect(convolver);
      convolver.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.rainGain = rainGain;
      this.riverGain = riverGain;
      this.bellsGain = bellsGain;
      this.wetBus = wetBus;
    }
    return this.ctx;
  }

  private startNatureGraph(): void {
    if (this.natureRunning) return;
    const ctx = this.ensureContext();
    const noiseBuf = createPinkBrownNoiseBuffer(ctx, 6);
    const now = ctx.currentTime;

    // 1. Rain Layer: soft highpass + gentle lowpass + subtle breeze modulation
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.setValueAtTime(320, now);

    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.setValueAtTime(2600, now);

    const rainLfo = ctx.createOscillator();
    rainLfo.type = 'sine';
    rainLfo.frequency.setValueAtTime(0.09, now);
    const rainLfoDepth = ctx.createGain();
    rainLfoDepth.gain.setValueAtTime(420, now);
    rainLfo.connect(rainLfoDepth);
    rainLfoDepth.connect(rainLp.frequency);

    rainSrc.connect(rainHp);
    rainHp.connect(rainLp);
    rainLp.connect(this.rainGain!);
    rainSrc.start(now);
    rainLfo.start(now);

    // 2. River Layer: warm rolling bandpass resonance
    const riverSrc = ctx.createBufferSource();
    riverSrc.buffer = noiseBuf;
    riverSrc.loop = true;

    const riverBp = ctx.createBiquadFilter();
    riverBp.type = 'bandpass';
    riverBp.frequency.setValueAtTime(420, now);
    riverBp.Q.setValueAtTime(0.95, now);

    const riverLfo = ctx.createOscillator();
    riverLfo.type = 'sine';
    riverLfo.frequency.setValueAtTime(0.14, now);
    const riverLfoDepth = ctx.createGain();
    riverLfoDepth.gain.setValueAtTime(160, now);
    riverLfo.connect(riverLfoDepth);
    riverLfoDepth.connect(riverBp.frequency);

    riverSrc.connect(riverBp);
    riverBp.connect(this.riverGain!);
    riverSrc.start(now + 0.4);
    riverLfo.start(now);

    this.noiseSources = [rainSrc, riverSrc];
    this.lfoOscs = [rainLfo, riverLfo];
    this.natureRunning = true;

    // 3. Temple Bells & Singing Bowl serene periodic chime
    const bowlFreqs = [256, 384, 320, 512, 288];
    const triggerBellCycle = () => {
      if (!this.natureRunning || this.levels.bells <= 0.02) return;
      const baseFreq = bowlFreqs[this.bellStep % bowlFreqs.length];
      this.bellStep += 1;
      this.playHarmonicBell(baseFreq, 0.45);
    };

    if (this.levels.bells > 0.02) {
      triggerBellCycle();
    }
    this.bellIntervalId = window.setInterval(triggerBellCycle, 7200);
  }

  public playHarmonicBell(baseFreq = 320, volumeScale = 0.35): void {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (!this.bellsGain) return;

    const now = ctx.currentTime;
    const ratios = [1.0, 2.0, 2.756];
    const gains = [0.28, 0.11, 0.06];
    const decays = [5.2, 3.6, 2.2];

    ratios.forEach((r, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * r, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gains[idx] * volumeScale, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decays[idx]);
      osc.connect(g);
      g.connect(this.bellsGain!);
      osc.start(now);
      osc.stop(now + decays[idx] + 0.08);
    });
  }

  private applyAllGains(): void {
    if (this.ctx && this.masterGain && this.rainGain && this.riverGain && this.bellsGain) {
      const duckMult = this.ducked ? 0.58 : 1.0;
      const t = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, this.sleepFade * duckMult * 0.92),
        t,
        0.16
      );
      this.rainGain.gain.setTargetAtTime(Math.max(0.0001, this.levels.rain * 0.85), t, 0.14);
      this.riverGain.gain.setTargetAtTime(Math.max(0.0001, this.levels.river * 0.9), t, 0.14);
      this.bellsGain.gain.setTargetAtTime(Math.max(0.0001, this.levels.bells * 0.95), t, 0.14);
    }

    if (this.ragaRunning) {
      this.ragaEngine.updateConfig({
        ragaKey: this.ragaKey,
        musicVolume: this.levels.raga * this.sleepFade * 0.65,
        ducked: this.ducked,
      });
    }
  }

  public async start(levels: AmbientMixerLevels, ragaKey: RagaKey, ducked = false): Promise<void> {
    this.levels = { ...levels };
    this.ragaKey = ragaKey;
    this.ducked = ducked;
    this.sleepFade = 1.0;

    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.startNatureGraph();

    if (levels.raga > 0.02 && !this.ragaRunning) {
      const preset = RAGA_PRESETS[ragaKey] || RAGA_PRESETS.yaman;
      this.ragaRunning = true;
      await this.ragaEngine.start({
        ragaKey,
        instrument: preset.defaultInstrument === 'sitar' ? 'bansuri' : preset.defaultInstrument,
        taal: preset.defaultTaal,
        tempoBpm: Math.max(48, preset.defaultTempoBpm - 8),
        sargamMelody: preset.defaultBandish,
        musicVolume: levels.raga * 0.65,
        rate: 0.9,
        ducked,
      });
    }

    this.applyAllGains();
  }

  public async updateLevels(levels: AmbientMixerLevels, ragaKey?: RagaKey): Promise<void> {
    const prevRaga = this.ragaKey;
    this.levels = { ...levels };
    if (ragaKey) this.ragaKey = ragaKey;

    if (levels.raga > 0.02 && !this.ragaRunning && this.natureRunning) {
      const preset = RAGA_PRESETS[this.ragaKey] || RAGA_PRESETS.yaman;
      this.ragaRunning = true;
      await this.ragaEngine.start({
        ragaKey: this.ragaKey,
        instrument: preset.defaultInstrument === 'sitar' ? 'bansuri' : preset.defaultInstrument,
        taal: preset.defaultTaal,
        tempoBpm: Math.max(48, preset.defaultTempoBpm - 8),
        sargamMelody: preset.defaultBandish,
        musicVolume: levels.raga * this.sleepFade * 0.65,
        rate: 0.9,
        ducked: this.ducked,
      });
    } else if (levels.raga <= 0.02 && this.ragaRunning) {
      this.ragaEngine.stop();
      this.ragaRunning = false;
    } else if (this.ragaRunning && prevRaga !== this.ragaKey) {
      const preset = RAGA_PRESETS[this.ragaKey] || RAGA_PRESETS.yaman;
      this.ragaEngine.updateConfig({
        ragaKey: this.ragaKey,
        sargamMelody: preset.defaultBandish,
      });
    }

    this.applyAllGains();
  }

  public setDucking(ducked: boolean): void {
    this.ducked = ducked;
    this.applyAllGains();
  }

  public setSleepFadeMultiplier(mult: number): void {
    this.sleepFade = Math.max(0, Math.min(1, mult));
    this.applyAllGains();
  }

  public stop(): void {
    this.natureRunning = false;
    if (this.bellIntervalId !== null) {
      window.clearInterval(this.bellIntervalId);
      this.bellIntervalId = null;
    }

    this.noiseSources.forEach((s) => {
      try { s.stop(); } catch { /* noop */ }
    });
    this.noiseSources = [];

    this.lfoOscs.forEach((o) => {
      try { o.stop(); } catch { /* noop */ }
    });
    this.lfoOscs = [];

    if (this.ragaRunning) {
      this.ragaEngine.stop();
      this.ragaRunning = false;
    }
  }
}
