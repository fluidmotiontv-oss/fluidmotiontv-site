import { APPROVED_AUDIO_TRACKS } from '../data/catalog';
import { AudioTrack } from '../types/store';

export interface ReactiveAudioLevels {
  bass: number;
  mid: number;
  high: number;
  energy: number;
  beatPhase: number;
  playing: boolean;
}
export interface DawnEngineState {
  playing: boolean;
  awaitingUnlock: boolean;
  track: AudioTrack;
  tuningHz: 432 | 528;
  volume: number;
  muted: boolean;
  loadedMp3Name: string | null;
  usingCustomMp3: boolean;
  usingProceduralFallback: boolean;
  rawPowerMode: boolean;
}
type StateListener = (state: DawnEngineState) => void;
const DAWN_TRACK = APPROVED_AUDIO_TRACKS[0];

/** A synthesized 16-second stereo harmonic loop, explicitly identified as procedural audio. */
function buildProceduralWavUrl(): string {
  const sampleRate = 22050;
  const durationSec = 16;
  const numSamples = sampleRate * durationSec;
  const numChannels = 2;
  const dataSize = numSamples * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); writeStr(8, 'WAVE'); writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true); view.setUint16(34, 16, true); writeStr(36, 'data'); view.setUint32(40, dataSize, true);
  const baseHz = 264;
  const barRoots = [1.0, 1.125, 0.8889, 0.75];
  const arpNotes = [1.0, 1.25, 1.5, 2.0, 1.5, 1.25, 1.875, 1.5];
  const beatDur = 60 / 90;
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.min(3, Math.floor(t / 4));
    const root = baseHz * barRoots[barIdx];
    const barLocal = t % 4;
    const barEnv = Math.min(1, barLocal / 0.14) * Math.min(1, (4 - barLocal) / 0.14);
    const padL = Math.sin(2 * Math.PI * root * t) * 0.22 + Math.sin(2 * Math.PI * root * 1.25 * t + 0.3) * 0.12 + Math.sin(2 * Math.PI * root * 1.5 * t) * 0.14;
    const padR = Math.sin(2 * Math.PI * root * t + 0.18) * 0.22 + Math.sin(2 * Math.PI * root * 1.25 * t) * 0.12 + Math.sin(2 * Math.PI * root * 1.5 * t + 0.35) * 0.14;
    const beatLocal = t % beatDur;
    const kickEnv = Math.exp(-beatLocal * 13.5);
    const kickFreq = 58 + 74 * Math.exp(-beatLocal * 28);
    const kick = Math.sin(2 * Math.PI * kickFreq * beatLocal) * kickEnv * 0.42;
    const eighthDur = beatDur * 0.5;
    const eighthIdx = Math.floor(t / eighthDur);
    const eighthLocal = t % eighthDur;
    const bellFreq = baseHz * 2 * arpNotes[eighthIdx % arpNotes.length];
    const bellEnv = Math.exp(-eighthLocal * 6.5) * (eighthIdx % 2 === 0 ? 1.0 : 0.65);
    const bell = (Math.sin(2 * Math.PI * bellFreq * eighthLocal) * 0.16 + Math.sin(2 * Math.PI * bellFreq * 2.0 * eighthLocal) * 0.05) * bellEnv;
    const pan = 0.5 + 0.3 * Math.sin(eighthIdx * 0.9);
    const loopEnv = Math.min(1, t / 0.04) * Math.min(1, (durationSec - t) / 0.04);
    const sampleL = Math.max(-0.95, Math.min(0.95, (padL * barEnv + kick + bell * (1 - pan * 0.5)) * loopEnv));
    const sampleR = Math.max(-0.95, Math.min(0.95, (padR * barEnv + kick + bell * (0.5 + pan * 0.5)) * loopEnv));
    view.setInt16(offset, Math.round(sampleL * 32767), true); offset += 2;
    view.setInt16(offset, Math.round(sampleR * 32767), true); offset += 2;
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

class DawnReactiveAudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private proceduralUrl: string | null = null;
  private customMp3Url: string | null = null;
  private unlockBound = false;
  private lastUnlockAt = 0;
  private fftBins: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private smoothBass = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
  private listeners = new Set<StateListener>();
  private state: DawnEngineState = {
    playing: false, awaitingUnlock: false, track: DAWN_TRACK, tuningHz: 528, volume: 0.72,
    muted: false, loadedMp3Name: null, usingCustomMp3: false, usingProceduralFallback: false, rawPowerMode: false,
  };
  private readonly liveDawnMp3Url = 'https://fluidmotiontv.site/audio/dawn1music.mp3';

  public getState() { return this.state; }
  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener); listener(this.state);
    return () => { this.listeners.delete(listener); };
  }
  private emit() { this.listeners.forEach((fn) => fn(this.state)); }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.proceduralUrl) this.proceduralUrl = buildProceduralWavUrl();
    if (!this.audioEl) {
      const el = document.createElement('audio');
      el.id = 'fluidmotion-reactive-audio'; el.loop = true; el.preload = 'none';
      el.setAttribute('playsinline', ''); el.crossOrigin = 'anonymous'; el.style.display = 'none';
      const online = typeof navigator === 'undefined' ? true : navigator.onLine;
      const useLive = online && !this.customMp3Url;
      this.state = { ...this.state, usingProceduralFallback: !useLive };
      el.src = this.customMp3Url || (useLive ? this.liveDawnMp3Url : this.proceduralUrl);
      el.addEventListener('error', () => {
        if (!this.customMp3Url && this.proceduralUrl && el.src !== this.proceduralUrl) {
          el.src = this.proceduralUrl;
          this.state = { ...this.state, usingProceduralFallback: true };
          if (this.state.playing) void el.play().catch(() => {});
          this.emit();
        }
      });
      el.volume = this.state.muted ? 0 : this.state.volume;
      el.playbackRate = this.state.tuningHz === 432 ? 432 / 528 : 1.0;
      document.body.appendChild(el);
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private ensureWebAudioGraph(): AudioContext | null {
    const AudioCtx = typeof window !== 'undefined'
      ? window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      : null;
    if (!AudioCtx) return null;
    const el = this.ensureAudioElement();
    if (!el) return null;
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256; this.analyser.smoothingTimeConstant = 0.76;
      this.fftBins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.setValueAtTime(this.state.muted ? 0 : this.state.volume, this.audioCtx.currentTime);
      this.mediaSource = this.audioCtx.createMediaElementSource(el);
      el.volume = 1.0;
      this.mediaSource.connect(this.masterGain); this.masterGain.connect(this.analyser); this.analyser.connect(this.audioCtx.destination);
      if (typeof this.audioCtx.createMediaStreamDestination === 'function') {
        this.streamDest = this.audioCtx.createMediaStreamDestination(); this.masterGain.connect(this.streamDest);
      }
    }
    return this.audioCtx;
  }

  public getAudioStream(): MediaStream | null { this.ensureWebAudioGraph(); return this.streamDest?.stream || null; }

  private bindGestureUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const cleanup = () => {
      this.unlockBound = false;
      window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('click', unlock, true);
      window.removeEventListener('keydown', unlock, true); window.removeEventListener('touchstart', unlock, true);
    };
    const unlock = () => {
      if (!this.state.playing) { cleanup(); return; }
      const el = this.ensureAudioElement(); const ctx = this.ensureWebAudioGraph();
      if (ctx?.state === 'suspended') void ctx.resume();
      if (el) void el.play().then(() => {
        this.lastUnlockAt = Date.now(); this.updateGain();
        this.state = { ...this.state, playing: true, awaitingUnlock: false }; this.emit(); cleanup();
      }).catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, true); window.addEventListener('click', unlock, true);
    window.addEventListener('keydown', unlock, true); window.addEventListener('touchstart', unlock, true);
  }

  public loadLocalMp3File(file: File): void {
    const el = this.ensureAudioElement(); if (!el) return;
    const ctx = this.ensureWebAudioGraph();
    if (this.customMp3Url) URL.revokeObjectURL(this.customMp3Url);
    this.customMp3Url = URL.createObjectURL(file); el.src = this.customMp3Url; el.currentTime = 0;
    this.state = { ...this.state, loadedMp3Name: file.name, usingCustomMp3: true, usingProceduralFallback: false, playing: true, awaitingUnlock: false };
    this.updateGain(); if (ctx?.state === 'suspended') void ctx.resume();
    void el.play().catch(() => { this.state = { ...this.state, awaitingUnlock: true }; this.bindGestureUnlock(); this.emit(); });
    this.emit();
  }

  public play(): void {
    const el = this.ensureAudioElement(); if (!el) return;
    const ctx = this.ensureWebAudioGraph();
    this.state = { ...this.state, playing: true }; this.updateGain();
    if (ctx?.state === 'suspended') void ctx.resume();
    void el.play().then(() => {
      this.state = { ...this.state, playing: true, awaitingUnlock: false }; this.emit();
    }).catch(() => {
      this.state = { ...this.state, playing: true, awaitingUnlock: true }; this.bindGestureUnlock(); this.emit();
    });
    this.emit();
  }
  public pause(): void { this.state = { ...this.state, playing: false, awaitingUnlock: false }; this.audioEl?.pause(); this.emit(); }
  public toggle(): void {
    if (Date.now() - this.lastUnlockAt < 400) return;
    const audible = this.state.playing && !this.state.awaitingUnlock && this.audioEl && !this.audioEl.paused && (!this.audioCtx || this.audioCtx.state === 'running');
    if (audible) this.pause(); else this.play();
  }
  public setRawPowerMode(enabled: boolean): void { this.state = { ...this.state, rawPowerMode: enabled }; this.emit(); }
  public setTrack(_track: AudioTrack): void { this.state = { ...this.state, track: DAWN_TRACK }; this.emit(); }
  public setTuning(hz: 432 | 528): void {
    this.state = { ...this.state, tuningHz: hz };
    if (this.audioEl) this.audioEl.playbackRate = hz === 432 ? 432 / 528 : 1.0;
    this.emit();
  }
  public setVolume(vol: number): void { this.state = { ...this.state, volume: Math.max(0, Math.min(1, vol)) }; this.updateGain(); this.emit(); }
  public setMuted(muted: boolean): void { this.state = { ...this.state, muted }; this.updateGain(); this.emit(); }
  private updateGain() {
    const level = this.state.muted ? 0 : this.state.volume;
    if (this.masterGain && this.audioCtx) {
      if (this.audioEl) this.audioEl.volume = 1.0;
      this.masterGain.gain.setTargetAtTime(level, this.audioCtx.currentTime, 0.04);
    } else if (this.audioEl) this.audioEl.volume = level;
  }
  public triggerElfChime(elfIndex: number): void {
    const ctx = this.ensureWebAudioGraph();
    if (!ctx || !this.masterGain || this.state.muted) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const ratios = [1.0, 1.125, 1.25, 1.5, 1.875];
    const ratio = ratios[Math.abs(elfIndex) % ratios.length];
    [1, 1.5, 2].forEach((mult, idx) => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine'; osc.frequency.setValueAtTime(this.state.tuningHz * ratio * mult, now + idx * 0.045);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.14 / (idx + 1), now + idx * 0.045 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.5);
      osc.connect(gain); gain.connect(this.masterGain!); osc.start(now + idx * 0.045); osc.stop(now + idx * 0.045 + 0.54);
    });
  }
  public triggerBeatDrop(): void { this.triggerElfChime(2); }
  public fillFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (this.analyser && this.state.playing && this.audioCtx?.state === 'running' && this.audioEl && !this.audioEl.paused) {
      this.analyser.getByteFrequencyData(target); return true;
    }
    return false;
  }
  public sampleReactiveLevels(elapsedSec: number): ReactiveAudioLevels {
    const bpm = this.state.tuningHz === 432 ? 90 * (432 / 528) : 90;
    const beatsPerSec = bpm / 60;
    const beatPhase = (elapsedSec * beatsPerSec) % 1;
    const powerGain = this.state.rawPowerMode ? 1.35 : 1.0;
    if (this.analyser && this.state.playing && this.audioCtx?.state === 'running' && this.audioEl && !this.audioEl.paused) {
      this.analyser.getByteFrequencyData(this.fftBins);
      let bSum = 0, mSum = 0, hSum = 0;
      for (let i = 0; i < 8; i++) bSum += this.fftBins[i];
      for (let i = 8; i < 36; i++) mSum += this.fftBins[i];
      for (let i = 36; i < 92; i++) hSum += this.fftBins[i];
      const rawBass = Math.min(1, (bSum / (8 * 175)) * powerGain);
      const rawMid = Math.min(1, (mSum / (28 * 145)) * powerGain);
      const rawHigh = Math.min(1, (hSum / (56 * 105)) * powerGain);
      this.smoothBass += (rawBass - this.smoothBass) * 0.32; this.smoothMid += (rawMid - this.smoothMid) * 0.26; this.smoothHigh += (rawHigh - this.smoothHigh) * 0.32;
      return { bass: this.smoothBass, mid: this.smoothMid, high: this.smoothHigh, energy: Math.min(1, this.smoothBass * 0.48 + this.smoothMid * 0.32 + this.smoothHigh * 0.2), beatPhase, playing: true };
    }
    if (this.state.playing) {
      const kickEnv = Math.pow(Math.max(0, 1 - beatPhase * 2.1), 2.0);
      const synthBass = Math.min(1, (0.28 + kickEnv * 0.68) * powerGain);
      const synthMid = Math.min(1, (0.32 + Math.abs(Math.sin(elapsedSec * beatsPerSec * Math.PI)) * 0.42) * powerGain);
      const synthHigh = Math.min(1, (0.24 + Math.pow(0.5 + 0.5 * Math.sin(elapsedSec * beatsPerSec * Math.PI * 2), 2) * 0.5) * powerGain);
      this.smoothBass += (synthBass - this.smoothBass) * 0.3; this.smoothMid += (synthMid - this.smoothMid) * 0.24; this.smoothHigh += (synthHigh - this.smoothHigh) * 0.28;
      return { bass: this.smoothBass, mid: this.smoothMid, high: this.smoothHigh, energy: Math.min(1, this.smoothBass * 0.5 + this.smoothMid * 0.3 + this.smoothHigh * 0.2), beatPhase, playing: true };
    }
    const idleWave = 0.22 + 0.12 * Math.sin(elapsedSec * 1.4);
    this.smoothBass += (idleWave - this.smoothBass) * 0.08; this.smoothMid += (idleWave * 0.9 - this.smoothMid) * 0.08; this.smoothHigh += (idleWave * 0.8 - this.smoothHigh) * 0.08;
    return { bass: this.smoothBass, mid: this.smoothMid, high: this.smoothHigh, energy: this.smoothBass, beatPhase, playing: false };
  }
}
export const dawnAudioEngine = new DawnReactiveAudioEngine();
