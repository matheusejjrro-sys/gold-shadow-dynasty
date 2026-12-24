/**
 * Procedural Web Audio synthesizer for 金 SHADOW.
 * Zero external audio downloads required — works 100% offline inside Android APK.
 */

class ShadowAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicNodes = [];
    this.musicPlaying = false;
    this.muted = false;
    this.musicVolume = 0.28;
    this.sfxVolume = 0.55;
    this.unlocked = false;

    try {
      const prefs = JSON.parse(localStorage.getItem('shadow_audio_prefs') || '{}');
      if (typeof prefs.muted === 'boolean') this.muted = prefs.muted;
      if (typeof prefs.musicVolume === 'number') this.musicVolume = Math.max(0, Math.min(1, prefs.musicVolume));
      if (typeof prefs.sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, prefs.sfxVolume));
    } catch { /* ignore storage errors */ }
  }

  _persist() {
    try {
      localStorage.setItem('shadow_audio_prefs', JSON.stringify({
        muted: this.muted,
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
      }));
    } catch { /* ignore */ }
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.master);
      this.unlocked = true;
    } catch {
      return null;
    }
    return this.ctx;
  }

  unlockAndStartAmbient() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.musicPlaying) this.startAmbient();
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.04);
    }
    this._persist();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.unlockAndStartAmbient();
    return this.muted;
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.06);
    }
    this._persist();
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.04);
    }
    this._persist();
  }

  /** Dark D-minor orchestral drone + filtered rain shimmer. */
  startAmbient() {
    const ctx = this.ensureContext();
    if (!ctx || this.musicPlaying) return;
    this.musicPlaying = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.2;
    filter.connect(this.musicGain);

    // Subtle slow breathing LFO on filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 90;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const freqs = [36.71, 55.0, 73.42, 87.31, 110.0]; // D1, A1, D2, F2, A2
    const types = ['sine', 'triangle', 'sine', 'sine', 'triangle'];
    const amps = [0.22, 0.08, 0.09, 0.04, 0.04];
    const oscs = freqs.map((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = types[i];
      o.frequency.value = f;
      o.detune.value = (i - 2) * 3.5;
      g.gain.value = amps[i];
      o.connect(g);
      g.connect(filter);
      o.start();
      return o;
    });

    // Soft filtered pink-ish rain bed
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.96 * b0 + white * 0.04;
      data[i] = b0 * 0.9;
    }
    const rain = ctx.createBufferSource();
    rain.buffer = buffer;
    rain.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 950;
    rainFilter.Q.value = 0.6;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.055;
    rain.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.musicGain);
    rain.start();

    this.musicNodes = [lfo, ...oscs, rain];
  }

  _tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case 'click':
        this._tone(680, 0.045, 'triangle', 0.09, 0, 420);
        break;
      case 'day':
        this._tone(220, 0.09, 'sine', 0.08, 0, 180);
        this._tone(440, 0.06, 'triangle', 0.04, 0.03);
        break;
      case 'buy':
        this._tone(392, 0.12, 'triangle', 0.14, 0);
        this._tone(587.33, 0.22, 'sine', 0.16, 0.06);
        break;
      case 'sell':
        this._tone(523.25, 0.12, 'triangle', 0.14, 0);
        this._tone(659.25, 0.22, 'sine', 0.16, 0.06);
        break;
      case 'dividend':
        this._tone(523.25, 0.16, 'sine', 0.13, 0);
        this._tone(659.25, 0.16, 'sine', 0.13, 0.07);
        this._tone(783.99, 0.28, 'sine', 0.15, 0.14);
        break;
      case 'levelUp':
        this._tone(293.66, 0.32, 'triangle', 0.18, 0);
        this._tone(440.00, 0.36, 'triangle', 0.16, 0.08);
        this._tone(587.33, 0.45, 'sine', 0.20, 0.16);
        this._tone(880.00, 0.60, 'sine', 0.14, 0.24);
        break;
      case 'shadow':
        this._tone(110, 0.36, 'sawtooth', 0.10, 0, 62);
        this._tone(311.13, 0.22, 'triangle', 0.10, 0.08);
        this._tone(293.66, 0.28, 'sine', 0.09, 0.16);
        break;
      case 'alert':
        this._tone(185, 0.24, 'square', 0.07, 0, 145);
        this._tone(185, 0.24, 'square', 0.07, 0.16, 130);
        break;
      case 'error':
        this._tone(140, 0.18, 'sawtooth', 0.12, 0, 92);
        break;
      case 'hit':
        this._tone(740, 0.09, 'sine', 0.14, 0, 980);
        break;
      case 'generation':
        // Solemn imperial bell chord
        this._tone(146.83, 1.8, 'triangle', 0.22, 0);
        this._tone(293.66, 1.6, 'sine', 0.16, 0.05);
        this._tone(440.00, 1.4, 'sine', 0.12, 0.12);
        this._tone(587.33, 1.2, 'sine', 0.10, 0.22);
        break;
      default:
        this._tone(520, 0.05, 'sine', 0.08);
    }
  }
}

export const AudioEngine = new ShadowAudioEngine();
