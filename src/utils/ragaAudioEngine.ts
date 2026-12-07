import {
  RAGA_PRESETS,
  SWARA_LABEL_HI,
  SWARA_RATIO_MAP,
  TAAL_LABELS,
} from '../data/ragaPresets';
import { MusicalInstrument, RagaKey, TaalPattern } from '../types/poetry';

export interface RagaEngineConfig {
  ragaKey: RagaKey;
  instrument: MusicalInstrument;
  taal: TaalPattern;
  tempoBpm: number;
  sargamMelody: string[];
  musicVolume: number;
  rate: number;
  ducked?: boolean;
  onSwaraChange?: (swaraToken: string, swaraLabelHi: string) => void;
}

interface DroneOscGroup {
  oscillators: OscillatorNode[];
  filter: BiquadFilterNode;
  lfo: OscillatorNode;
  droneGain: GainNode;
}

function resolveSwaraHz(
  token: string,
  tonicHz: number,
  instrument: MusicalInstrument
): number {
  const ratio = SWARA_RATIO_MAP[token] ?? 1.0;
  const registerMultiplier =
    instrument === 'bansuri'
      ? 2.0
      : instrument === 'santoor'
        ? 2.0
        : instrument === 'sitar'
          ? 1.5
          : 1.0;
  return tonicHz * ratio * registerMultiplier;
}

function buildReverbImpulse(ctx: BaseAudioContext, seconds = 1.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, 2.4);
      channelData[i] = (Math.random() * 2 - 1) * decay * 0.35;
    }
  }
  return impulse;
}

function scheduleTanpuraDrone(
  ctx: BaseAudioContext,
  destination: AudioNode,
  tonicHz: number,
  fifthRatio: number,
  now: number
): DroneOscGroup {
  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.0001, now);
  droneGain.gain.exponentialRampToValueAtTime(0.22, now + 0.9);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(520, now);
  filter.Q.setValueAtTime(2.6, now);

  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.16, now);
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(140, now);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start(now);

  filter.connect(droneGain);
  droneGain.connect(destination);

  // Classic 4-string Tanpura tuning: Pa/Ma (dominant), Sa' (upper), Sa' (upper detuned), Sa (kharaj)
  const droneRatios = [
    { ratio: fifthRatio, detune: -3, vol: 0.24, type: 'sawtooth' as OscillatorType },
    { ratio: 1.0, detune: 2.5, vol: 0.28, type: 'sawtooth' as OscillatorType },
    { ratio: 1.0, detune: -2.5, vol: 0.24, type: 'triangle' as OscillatorType },
    { ratio: 0.5, detune: 0, vol: 0.32, type: 'triangle' as OscillatorType },
  ];

  const oscillators: OscillatorNode[] = [];
  for (const str of droneRatios) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = str.type;
    osc.frequency.setValueAtTime(tonicHz * str.ratio, now);
    osc.detune.setValueAtTime(str.detune, now);
    g.gain.setValueAtTime(str.vol, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    oscillators.push(osc);
  }

  return { oscillators, filter, lfo, droneGain };
}

function scheduleInstrumentNote(
  ctx: BaseAudioContext,
  destination: AudioNode,
  instrument: MusicalInstrument,
  freqHz: number,
  prevFreqHz: number | null,
  startTime: number,
  durationSec: number
): void {
  if (instrument === 'tanpura') return;

  if (instrument === 'bansuri') {
    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(0.32, startTime + Math.min(0.14, durationSec * 0.24));
    noteGain.gain.setValueAtTime(0.28, startTime + durationSec * 0.68);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 0.96);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, startTime);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    const startFreq = prevFreqHz && prevFreqHz !== freqHz ? prevFreqHz : freqHz;
    osc1.frequency.setValueAtTime(startFreq, startTime);
    osc1.frequency.exponentialRampToValueAtTime(freqHz, startTime + Math.min(0.08, durationSec * 0.16));

    // Gentle bamboo overtone
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freqHz * 2, startTime);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.06, startTime);

    // Subtle breath vibrato
    const vib = ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(5.1, startTime);
    const vibDepth = ctx.createGain();
    vibDepth.gain.setValueAtTime(3.2, startTime);
    vib.connect(vibDepth);
    vibDepth.connect(osc1.frequency);

    osc1.connect(filter);
    osc2.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(destination);

    osc1.start(startTime);
    osc2.start(startTime);
    vib.start(startTime);
    osc1.stop(startTime + durationSec);
    osc2.stop(startTime + durationSec);
    vib.stop(startTime + durationSec);
    return;
  }

  if (instrument === 'santoor') {
    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(0.34, startTime + 0.012);
    noteGain.gain.exponentialRampToValueAtTime(0.08, startTime + durationSec * 0.45);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 1.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, startTime);
    filter.frequency.exponentialRampToValueAtTime(1100, startTime + durationSec);

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const o3 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o3.type = 'sine';
    o1.frequency.setValueAtTime(freqHz, startTime);
    o2.frequency.setValueAtTime(freqHz, startTime);
    o2.detune.setValueAtTime(5.5, startTime);
    o3.frequency.setValueAtTime(freqHz * 2, startTime);

    const o3Gain = ctx.createGain();
    o3Gain.gain.setValueAtTime(0.22, startTime);

    o1.connect(filter);
    o2.connect(filter);
    o3.connect(o3Gain);
    o3Gain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(destination);

    const endTime = startTime + durationSec * 1.2;
    o1.start(startTime);
    o2.start(startTime);
    o3.start(startTime);
    o1.stop(endTime);
    o2.stop(endTime);
    o3.stop(endTime);
    return;
  }

  // Sitar: resonant plucked harmonic with jawari brightness + subtle meend
  const noteGain = ctx.createGain();
  noteGain.gain.setValueAtTime(0.0001, startTime);
  noteGain.gain.linearRampToValueAtTime(0.28, startTime + 0.018);
  noteGain.gain.exponentialRampToValueAtTime(0.075, startTime + durationSec * 0.55);
  noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec * 1.05);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freqHz * 2.6, startTime);
  filter.frequency.exponentialRampToValueAtTime(freqHz * 1.35, startTime + durationSec * 0.85);
  filter.Q.setValueAtTime(2.1, startTime);

  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  const startFreq = prevFreqHz ? prevFreqHz * 0.96 + freqHz * 0.04 : freqHz * 0.97;
  o1.frequency.setValueAtTime(startFreq, startTime);
  o1.frequency.exponentialRampToValueAtTime(freqHz, startTime + Math.min(0.06, durationSec * 0.14));

  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(freqHz, startTime);

  o1.connect(filter);
  o2.connect(noteGain);
  filter.connect(noteGain);
  noteGain.connect(destination);

  const endTime = startTime + durationSec * 1.08;
  o1.start(startTime);
  o2.start(startTime);
  o1.stop(endTime);
  o2.stop(endTime);
}

function scheduleTablaBeat(
  ctx: BaseAudioContext,
  destination: AudioNode,
  isSam: boolean,
  isAccent: boolean,
  startTime: number
): void {
  if (isSam || isAccent) {
    // Warm resonant Bayan bass thump
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(isSam ? 92 : 82, startTime);
    bassOsc.frequency.exponentialRampToValueAtTime(48, startTime + 0.18);

    bassGain.gain.setValueAtTime(0.0001, startTime);
    bassGain.gain.linearRampToValueAtTime(isSam ? 0.22 : 0.14, startTime + 0.01);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);

    bassOsc.connect(bassGain);
    bassGain.connect(destination);
    bassOsc.start(startTime);
    bassOsc.stop(startTime + 0.26);
  }

  // Soft Dayan woody syllable
  const treOsc = ctx.createOscillator();
  const treGain = ctx.createGain();
  treOsc.type = 'triangle';
  treOsc.frequency.setValueAtTime(isSam ? 390 : 340, startTime);
  treOsc.frequency.exponentialRampToValueAtTime(240, startTime + 0.07);

  treGain.gain.setValueAtTime(0.0001, startTime);
  treGain.gain.linearRampToValueAtTime(isSam ? 0.095 : 0.055, startTime + 0.006);
  treGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);

  treOsc.connect(treGain);
  treGain.connect(destination);
  treOsc.start(startTime);
  treOsc.stop(startTime + 0.11);
}

export class RagaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private drone: DroneOscGroup | null = null;
  private timerId: number | null = null;
  private swaraTimeoutIds: number[] = [];

  private config: RagaEngineConfig = {
    ragaKey: 'yaman',
    instrument: 'bansuri',
    taal: 'dadra',
    tempoBpm: 68,
    sargamMelody: RAGA_PRESETS.yaman.defaultBandish,
    musicVolume: 0.42,
    rate: 1.0,
    ducked: false,
  };

  private isRunning = false;
  private isPaused = false;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private prevFreqHz: number | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.2, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.84, ctx.currentTime);

      const wetBus = ctx.createGain();
      wetBus.gain.setValueAtTime(0.28, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = buildReverbImpulse(ctx, 1.7);

      dryBus.connect(masterGain);
      wetBus.connect(convolver);
      convolver.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.dryBus = dryBus;
      this.wetBus = wetBus;
    }
    return this.ctx;
  }

  private applyMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const duckFactor = this.config.ducked ? 0.54 : 1.0;
    const target = Math.max(0.0001, Math.min(1, this.config.musicVolume) * duckFactor * 0.72);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
  }

  private rebuildDrone(): void {
    if (!this.ctx || !this.dryBus) return;
    if (this.drone) {
      const old = this.drone;
      const t = this.ctx.currentTime;
      old.droneGain.gain.setTargetAtTime(0.0001, t, 0.15);
      setTimeout(() => {
        old.oscillators.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
        });
        try { old.lfo.stop(); } catch { /* noop */ }
      }, 280);
      this.drone = null;
    }

    const preset = RAGA_PRESETS[this.config.ragaKey] || RAGA_PRESETS.yaman;
    this.drone = scheduleTanpuraDrone(
      this.ctx,
      this.dryBus,
      preset.tonicHz,
      preset.droneFifthRatio,
      this.ctx.currentTime
    );
  }

  private schedulerTick = (): void => {
    if (!this.isRunning || this.isPaused || !this.ctx || !this.dryBus || !this.wetBus) {
      return;
    }

    const lookaheadSec = 0.28;
    const now = this.ctx.currentTime;
    if (this.nextNoteTime < now - 0.1) {
      this.nextNoteTime = now + 0.05;
    }

    while (this.nextNoteTime < now + lookaheadSec) {
      this.scheduleSingleStep(this.nextNoteTime);
      const effectiveBpm = Math.max(38, Math.min(125, this.config.tempoBpm * this.config.rate));
      const beatDuration = 60 / effectiveBpm;
      this.nextNoteTime += beatDuration;
      this.stepIndex += 1;
    }
  };

  private scheduleSingleStep(stepTime: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;

    const preset = RAGA_PRESETS[this.config.ragaKey] || RAGA_PRESETS.yaman;
    const melody =
      this.config.sargamMelody.length > 0 ? this.config.sargamMelody : preset.defaultBandish;
    const swara = melody[this.stepIndex % melody.length] || 'S';

    const effectiveBpm = Math.max(38, Math.min(125, this.config.tempoBpm * this.config.rate));
    const beatSec = 60 / effectiveBpm;

    // Schedule melodic instrument note
    const freq = resolveSwaraHz(swara, preset.tonicHz, this.config.instrument);
    const noteNode = this.ctx.createGain();
    noteNode.gain.setValueAtTime(1, stepTime);
    noteNode.connect(this.dryBus);
    noteNode.connect(this.wetBus);

    scheduleInstrumentNote(
      this.ctx,
      noteNode,
      this.config.instrument,
      freq,
      this.prevFreqHz,
      stepTime,
      beatSec * 0.92
    );
    this.prevFreqHz = freq;

    // Schedule Taal stroke
    const taalInfo = TAAL_LABELS[this.config.taal] || TAAL_LABELS.dadra;
    const beatInCycle = this.stepIndex % taalInfo.beats;
    const isSam = beatInCycle === 0;
    const isAccent = taalInfo.accentBeats.includes(beatInCycle);
    scheduleTablaBeat(this.ctx, this.dryBus, isSam, isAccent, stepTime);

    // Notify UI when this note becomes audible
    const delayMs = Math.max(0, (stepTime - this.ctx.currentTime) * 1000);
    const tid = window.setTimeout(() => {
      if (this.isRunning && !this.isPaused) {
        this.config.onSwaraChange?.(swara, SWARA_LABEL_HI[swara] || swara);
      }
    }, delayMs);
    this.swaraTimeoutIds.push(tid);
    if (this.swaraTimeoutIds.length > 24) {
      this.swaraTimeoutIds.shift();
    }
  }

  public async start(config: RagaEngineConfig): Promise<void> {
    this.config = { ...config };
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.isRunning = true;
    this.isPaused = false;
    this.stepIndex = 0;
    this.prevFreqHz = null;
    this.nextNoteTime = ctx.currentTime + 0.08;

    this.applyMasterGain();
    this.rebuildDrone();

    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
    }
    this.schedulerTick();
    this.timerId = window.setInterval(this.schedulerTick, 90);
  }

  public updateConfig(partial: Partial<RagaEngineConfig>): void {
    const prevRaga = this.config.ragaKey;
    this.config = { ...this.config, ...partial };
    if (!this.isRunning || !this.ctx) return;

    this.applyMasterGain();
    if (partial.ragaKey && partial.ragaKey !== prevRaga) {
      this.prevFreqHz = null;
      this.rebuildDrone();
    }
  }

  public setDucking(ducked: boolean): void {
    this.config.ducked = ducked;
    this.applyMasterGain();
  }

  public async pause(): Promise<void> {
    this.isPaused = true;
    if (this.ctx && this.ctx.state === 'running') {
      await this.ctx.suspend();
    }
  }

  public async resume(): Promise<void> {
    this.isPaused = false;
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  public stop(): void {
    this.isRunning = false;
    this.isPaused = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.swaraTimeoutIds.forEach((id) => window.clearTimeout(id));
    this.swaraTimeoutIds = [];

    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }

    if (this.drone) {
      const old = this.drone;
      this.drone = null;
      setTimeout(() => {
        old.oscillators.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
        });
        try { old.lfo.stop(); } catch { /* noop */ }
      }, 150);
    }
  }
}

function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const ch0 = buffer.getChannelData(0);
  const ch1 = numChannels > 1 ? buffer.getChannelData(1) : ch0;

  let offset = 44;
  for (let i = 0; i < length; i++) {
    const s0 = Math.max(-1, Math.min(1, ch0[i]));
    const s1 = Math.max(-1, Math.min(1, ch1[i]));
    view.setInt16(offset, s0 < 0 ? s0 * 0x8000 : s0 * 0x7fff, true);
    offset += 2;
    if (numChannels > 1) {
      view.setInt16(offset, s1 < 0 ? s1 * 0x8000 : s1 * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function renderRagaCompositionWav(options: {
  ragaKey: RagaKey;
  instrument: MusicalInstrument;
  taal: TaalPattern;
  tempoBpm: number;
  sargamMelody: string[];
  rate?: number;
}): Promise<Blob> {
  const sampleRate = 44100;
  const preset = RAGA_PRESETS[options.ragaKey] || RAGA_PRESETS.yaman;
  const melody =
    options.sargamMelody.length > 0 ? options.sargamMelody : preset.defaultBandish;
  const effectiveBpm = Math.max(40, Math.min(120, options.tempoBpm * (options.rate || 1)));
  const beatSec = 60 / effectiveBpm;
  const totalSteps = Math.min(36, Math.max(24, melody.length * 2));
  const durationSec = Math.min(28, Math.max(14, totalSteps * beatSec + 1.8));

  const offline = new OfflineAudioContext(2, Math.floor(sampleRate * durationSec), sampleRate);

  const compressor = offline.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-15, 0);
  compressor.ratio.setValueAtTime(3.0, 0);

  const master = offline.createGain();
  master.gain.setValueAtTime(0.0001, 0);
  master.gain.linearRampToValueAtTime(0.75, 0.8);
  master.gain.setValueAtTime(0.75, Math.max(1.2, durationSec - 1.4));
  master.gain.exponentialRampToValueAtTime(0.0001, durationSec - 0.05);

  const dry = offline.createGain();
  dry.gain.setValueAtTime(0.84, 0);
  const wet = offline.createGain();
  wet.gain.setValueAtTime(0.26, 0);
  const convolver = offline.createConvolver();
  convolver.buffer = buildReverbImpulse(offline, 1.6);

  dry.connect(master);
  wet.connect(convolver);
  convolver.connect(master);
  master.connect(compressor);
  compressor.connect(offline.destination);

  scheduleTanpuraDrone(offline, dry, preset.tonicHz, preset.droneFifthRatio, 0);

  const taalInfo = TAAL_LABELS[options.taal] || TAAL_LABELS.dadra;
  let prevFreq: number | null = null;

  for (let step = 0; step < totalSteps; step++) {
    const t = 0.4 + step * beatSec;
    if (t + beatSec > durationSec - 0.4) break;
    const swara = melody[step % melody.length] || 'S';
    const freq = resolveSwaraHz(swara, preset.tonicHz, options.instrument);
    const noteBus = offline.createGain();
    noteBus.connect(dry);
    noteBus.connect(wet);
    scheduleInstrumentNote(
      offline,
      noteBus,
      options.instrument,
      freq,
      prevFreq,
      t,
      beatSec * 0.92
    );
    prevFreq = freq;

    const beatInCycle = step % taalInfo.beats;
    scheduleTablaBeat(
      offline,
      dry,
      beatInCycle === 0,
      taalInfo.accentBeats.includes(beatInCycle),
      t
    );
  }

  const rendered = await offline.startRendering();
  return encodeAudioBufferToWav(rendered);
}
