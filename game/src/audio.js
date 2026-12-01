// Emberfall Isle — sound, synthesized live with WebAudio. No audio files,
// no network: every effect is a small oscillator or noise burst, original
// and tiny. Starts only after the first user gesture, as browsers require.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.4, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  chop() { this.noise(0.09, 0.5, 900); this.tone(140, 0.08, 'triangle', 0.4, 70); }
  mine() { this.tone(520, 0.07, 'square', 0.22, 300); this.noise(0.05, 0.3, 2400); }
  pickup() { this.tone(660, 0.09, 'sine', 0.4, 990); }
  craft() { this.tone(392, 0.12, 'triangle', 0.4); setTimeout(() => this.tone(523, 0.16, 'triangle', 0.4), 90); }
  eat() { this.tone(300, 0.1, 'sine', 0.35, 420); }
  hurt() { this.tone(180, 0.22, 'sawtooth', 0.4, 90); }
  wispDie() { this.tone(880, 0.25, 'sine', 0.35, 220); this.noise(0.18, 0.2, 1800); }
  wispHit() { this.tone(240, 0.1, 'square', 0.25, 160); }
  dawn() { this.tone(523, 0.3, 'sine', 0.3); setTimeout(() => this.tone(659, 0.3, 'sine', 0.3), 140); setTimeout(() => this.tone(784, 0.4, 'sine', 0.3), 280); }
  dusk() { this.tone(392, 0.35, 'sine', 0.3, 262); setTimeout(() => this.tone(311, 0.45, 'sine', 0.3, 196), 160); }
  gameOver() { this.tone(330, 0.4, 'triangle', 0.35, 220); setTimeout(() => this.tone(220, 0.6, 'triangle', 0.35, 147), 300); }
  denied() { this.tone(160, 0.12, 'square', 0.25, 120); }
}
