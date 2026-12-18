export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(flag) {
    this.enabled = !!flag;
  }

  _ready() {
    return this.enabled && this.ctx && this.ctx.state === 'running';
  }

  _createNoiseBuffer() {
    const length = this.ctx.sampleRate * 1.2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  playShot(weaponId, volume = 1.0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const v = Math.max(0.05, Math.min(1, volume));

    if (weaponId === 'knife') {
      this._noiseBurst(t, 0.08, 1200, 0.22 * v, 'bandpass');
      return;
    }

    const profiles = {
      ak47: { freq: 145, decay: 0.14, nFreq: 1400, nDecay: 0.13, gain: 0.34, punch: 0.9 },
      m4a1: { freq: 195, decay: 0.10, nFreq: 1800, nDecay: 0.095, gain: 0.28, punch: 0.7 },
      mp5: { freq: 240, decay: 0.075, nFreq: 2100, nDecay: 0.07, gain: 0.22, punch: 0.55 },
      awp: { freq: 88, decay: 0.36, nFreq: 950, nDecay: 0.34, gain: 0.52, punch: 1.0 },
      deagle: { freq: 120, decay: 0.22, nFreq: 1300, nDecay: 0.19, gain: 0.42, punch: 0.95 },
      usp: { freq: 340, decay: 0.065, nFreq: 2600, nDecay: 0.055, gain: 0.18, punch: 0.4 },
      glock: { freq: 260, decay: 0.08, nFreq: 1900, nDecay: 0.07, gain: 0.22, punch: 0.5 }
    };
    const p = profiles[weaponId] || profiles.m4a1;

    // Noise crack
    this._noiseBurst(t, p.nDecay, p.nFreq, p.gain * v, 'lowpass');

    // Low body punch oscillator
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(p.freq, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + p.decay);
    g.gain.setValueAtTime(p.gain * p.punch * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + p.decay);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + p.decay + 0.02);
  }

  _noiseBurst(startTime, duration, cutoff, gainVal, filterType = 'lowpass') {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoff, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.28), startTime + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  playHit(headshot = false) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = headshot ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(headshot ? 1480 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 920 : 280, t + (headshot ? 0.14 : 0.06));
    g.gain.setValueAtTime(headshot ? 0.24 : 0.13, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (headshot ? 0.15 : 0.065));
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  playReload() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._click(t, 420, 0.12);
    this._click(t + 0.22, 680, 0.10);
  }

  playStep() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noiseBurst(t, 0.055, 520, 0.045, 'bandpass');
  }

  playBombBeep(urgent = 0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    const f = 1040 + urgent * 480;
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.08 + urgent * 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  playBombPlant() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    [880, 1180, 1480].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.09);
      g.gain.setValueAtTime(0.14, t + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.08);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.09);
      osc.stop(t + i * 0.09 + 0.09);
    });
  }

  playExplosion() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noiseBurst(t, 1.0, 460, 0.65, 'lowpass');
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, t);
    osc.frequency.exponentialRampToValueAtTime(18, t + 0.85);
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.95);
  }

  playDefuse() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    [523, 659, 784, 1046].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.075);
      g.gain.setValueAtTime(0.14, t + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.075 + 0.2);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.075);
      osc.stop(t + i * 0.075 + 0.22);
    });
  }

  playRoundEnd(won) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const notes = won ? [392, 523, 659] : [330, 262, 196];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.12);
      g.gain.setValueAtTime(0.16, t + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.3);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t + i * 0.12);
      osc.stop(t + i * 0.12 + 0.32);
    });
  }

  playBuy() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._click(t, 920, 0.10);
    this._click(t + 0.055, 1340, 0.09);
  }

  _click(t, freq, gainVal) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.045);
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.055);
  }
}
