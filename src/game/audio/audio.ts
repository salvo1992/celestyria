/**
 * Original procedural audio. Music, ambience and sound effects are synthesised
 * with the Web Audio API, so the build ships without third-party audio assets.
 */

type Sfx = 'click' | 'place' | 'upgrade' | 'complete' | 'error' | 'coin' | 'gong' | 'reward' | 'fanfare' | 'petal';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private ambienceTimer: number | null = null;
  private musicStep = 0;
  private started = false;
  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private ambienceVolume = 0.35;

  ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume * 0.5;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.master);
      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.ambienceVolume * 0.4;
      this.ambienceGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  /** Must be called from a user gesture the first time. */
  start(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.started) return;
    this.started = true;
    this.startMusic();
    this.startAmbience();
  }

  setVolumes(partial: { music?: number; sfx?: number; ambience?: number }): void {
    if (partial.music !== undefined) {
      this.musicVolume = partial.music;
      if (this.musicGain) this.musicGain.gain.value = this.musicVolume * 0.5;
    }
    if (partial.sfx !== undefined) {
      this.sfxVolume = partial.sfx;
      if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
    }
    if (partial.ambience !== undefined) {
      this.ambienceVolume = partial.ambience;
      if (this.ambienceGain) this.ambienceGain.gain.value = this.ambienceVolume * 0.4;
    }
  }

  private note(
    freq: number,
    time: number,
    duration: number,
    type: OscillatorType,
    gainTarget: GainNode | null,
    peak = 0.25,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !gainTarget) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(gainTarget);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private pluck(freq: number, at: number, duration = 1.2, gain = 0.2): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2200;
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 2.004;
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(env);
    osc2.connect(env);
    env.connect(filter);
    filter.connect(this.musicGain);
    osc.start(at);
    osc2.start(at);
    osc.stop(at + duration + 0.1);
    osc2.stop(at + duration + 0.1);
  }

  private startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicTimer !== null) return;
    const scale = [293.66, 329.63, 370.0, 440.0, 493.88, 587.33, 659.25]; // D pentatonic
    const bass = [146.83, 130.81, 174.61, 146.83];
    const melodyPattern = [0, 2, 4, 3, 5, 4, 2, 1, 3, 5, 6, 4, 2, 3, 1, 0];
    const schedule = () => {
      const now = this.ctx ? this.ctx.currentTime + 0.08 : 0;
      const step = this.musicStep;
      if (step % 4 === 0) {
        this.note(bass[Math.floor(step / 4) % bass.length], now, 3.4, 'sine', this.musicGain, 0.16);
      }
      const idx = melodyPattern[step % melodyPattern.length];
      if (step % 2 === 0 || step % 7 === 3) {
        this.pluck(scale[idx], now, 1.6 + (step % 3) * 0.4, 0.16);
      }
      if (step % 8 === 5) {
        this.pluck(scale[(idx + 2) % scale.length] / 2, now + 0.24, 1.1, 0.1);
      }
      this.musicStep += 1;
      this.musicTimer = window.setTimeout(schedule, 1150);
    };
    schedule();
  }

  private startAmbience(): void {
    const ctx = this.ensureContext();
    const ambienceTarget = this.ambienceGain;
    if (!ctx || !ambienceTarget || this.ambienceTimer !== null) return;
    // Water: filtered noise loop.
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ambienceTarget);
    source.start();

    const chirp = () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + 0.05;
      const base = 1400 + Math.random() * 900;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.18);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g);
      g.connect(ambienceTarget);
      osc.start(now);
      osc.stop(now + 0.3);
      this.ambienceTimer = window.setTimeout(chirp, 3500 + Math.random() * 7000);
    };
    chirp();
  }

  private noiseBurst(duration = 0.18, cutoff = 1400, gainValue = 0.3): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.value = gainValue;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  play(sfx: Sfx): void {
    if (!this.started) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + 0.01;
    switch (sfx) {
      case 'click':
        this.note(760, now, 0.07, 'triangle', this.sfxGain, 0.12);
        break;
      case 'place':
        this.note(196, now, 0.16, 'sine', this.sfxGain, 0.22);
        this.note(392, now + 0.02, 0.12, 'triangle', this.sfxGain, 0.1);
        this.noiseBurst(0.1, 900, 0.12);
        break;
      case 'upgrade':
        this.note(523.25, now, 0.5, 'sine', this.sfxGain, 0.16);
        this.note(783.99, now + 0.08, 0.6, 'sine', this.sfxGain, 0.13);
        this.note(1046.5, now + 0.16, 0.8, 'triangle', this.sfxGain, 0.1);
        break;
      case 'complete':
        [659.25, 880, 987.77].forEach((f, i) => this.note(f, now + i * 0.09, 0.5, 'triangle', this.sfxGain, 0.14));
        break;
      case 'error':
        this.note(155, now, 0.16, 'square', this.sfxGain, 0.09);
        this.note(130, now + 0.1, 0.2, 'square', this.sfxGain, 0.07);
        break;
      case 'coin':
        this.note(1046.5, now, 0.1, 'triangle', this.sfxGain, 0.1);
        this.note(1318.5, now + 0.06, 0.18, 'triangle', this.sfxGain, 0.09);
        break;
      case 'gong':
        this.note(98, now, 2.4, 'sine', this.sfxGain, 0.25);
        this.note(147, now, 2.0, 'sine', this.sfxGain, 0.14);
        this.noiseBurst(0.6, 500, 0.14);
        break;
      case 'reward':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.note(f, now + i * 0.08, 0.6, 'sine', this.sfxGain, 0.12));
        break;
      case 'fanfare':
        [392, 523.25, 659.25, 783.99].forEach((f, i) => this.note(f, now + i * 0.14, 0.9, 'triangle', this.sfxGain, 0.13));
        this.noiseBurst(0.5, 2400, 0.08);
        break;
      case 'petal':
        this.note(1760, now, 0.06, 'sine', this.sfxGain, 0.05);
        break;
    }
  }
}

export const audio = new AudioEngine();
