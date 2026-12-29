/**
 * Lightweight Web Audio API synthesizer for HARBOUR CRANE (G0775).
 * Produces crisp industrial SFX and subtle harbour ambience with zero
 * external asset dependencies and built-in cooldowns to prevent spam.
 */
export class AudioSystem {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.ambienceGain = null;
    this.cooldowns = new Map();
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(this.enabled ? 0.035 : 0, this.ctx.currentTime, 0.15);
    }
  }

  _canPlay(key, minGapMs = 120) {
    if (!this.enabled) return false;
    const now = performance.now();
    const last = this.cooldowns.get(key) || 0;
    if (now - last < minGapMs) return false;
    this.cooldowns.set(key, now);
    return true;
  }

  _playTone({ freq = 220, endFreq = null, duration = 0.12, type = 'triangle', gain = 0.08 } = {}) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  startAmbience() {
    const ctx = this._ensureContext();
    if (!ctx || this.ambienceGain) return;

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    const gain = ctx.createGain();
    gain.gain.value = this.enabled ? 0.035 : 0;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    this.ambienceGain = gain;
  }

  playEngineHum() {
    if (!this._canPlay('engine', 220)) return;
    this._playTone({ freq: 58, endFreq: 64, duration: 0.2, type: 'sawtooth', gain: 0.018 });
  }

  playHookMove() {
    if (!this._canPlay('hook', 180)) return;
    this._playTone({ freq: 310, endFreq: 340, duration: 0.12, type: 'sine', gain: 0.02 });
  }

  playAttach() {
    if (!this._canPlay('attach', 200)) return;
    this._playTone({ freq: 140, endFreq: 90, duration: 0.11, type: 'square', gain: 0.06 });
    setTimeout(() => this._playTone({ freq: 520, endFreq: 640, duration: 0.09, type: 'triangle', gain: 0.05 }), 60);
  }

  playRelease() {
    if (!this._canPlay('release', 200)) return;
    this._playTone({ freq: 180, endFreq: 85, duration: 0.14, type: 'triangle', gain: 0.06 });
  }

  playCollision() {
    if (!this._canPlay('collision', 320)) return;
    this._playTone({ freq: 110, endFreq: 42, duration: 0.18, type: 'sawtooth', gain: 0.09 });
  }

  playDeliverySuccess() {
    if (!this._canPlay('delivery', 300)) return;
    this._playTone({ freq: 440, endFreq: 440, duration: 0.12, type: 'triangle', gain: 0.07 });
    setTimeout(() => this._playTone({ freq: 554, endFreq: 554, duration: 0.12, type: 'triangle', gain: 0.07 }), 110);
    setTimeout(() => this._playTone({ freq: 659, endFreq: 659, duration: 0.24, type: 'triangle', gain: 0.08 }), 220);
  }

  playButtonClick() {
    if (!this._canPlay('button', 80)) return;
    this._playTone({ freq: 620, endFreq: 480, duration: 0.06, type: 'sine', gain: 0.04 });
  }
}
