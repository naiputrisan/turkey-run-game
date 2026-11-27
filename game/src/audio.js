// All sound is synthesised live with WebAudio: no audio files, no network,
// just oscillators and a little noise shaped into gobbles, whooshes and
// chimes. The game starts muted until the first key press, because browsers
// only let audio start after a gesture.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
  }

  // Call once from the first user gesture; safe to call again.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.22;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.22;
    return this.muted;
  }

  _tone(frequency, duration, type, slideTo, volume) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume || 0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  _noise(duration, volume, lowpass) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume || 0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  // The turkey's own voice: two quick low blips.
  gobble() {
    this._tone(320, 0.09, 'square', 180, 0.35);
    window.setTimeout(() => this._tone(280, 0.12, 'square', 150, 0.35), 90);
  }

  jump() {
    this._tone(280, 0.16, 'sine', 620, 0.4);
  }

  doubleJump() {
    this._tone(420, 0.14, 'sine', 840, 0.35);
  }

  slide() {
    this._noise(0.18, 0.25, 900);
  }

  pickup() {
    this._tone(880, 0.1, 'triangle', null, 0.45);
    window.setTimeout(() => this._tone(1318, 0.14, 'triangle', null, 0.45), 70);
  }

  drumstick() {
    [523, 659, 784, 1046].forEach((frequency, i) => {
      window.setTimeout(() => this._tone(frequency, 0.16, 'triangle', null, 0.45), i * 70);
    });
  }

  hit() {
    this._noise(0.25, 0.6, 700);
    this._tone(160, 0.3, 'sawtooth', 60, 0.5);
  }

  caught() {
    [392, 330, 262, 196].forEach((frequency, i) => {
      window.setTimeout(() => this._tone(frequency, 0.28, 'sawtooth', frequency * 0.8, 0.4), i * 160);
    });
  }

  escaped() {
    [523, 659, 784, 1046, 1318].forEach((frequency, i) => {
      window.setTimeout(() => this._tone(frequency, 0.3, 'triangle', null, 0.45), i * 110);
    });
  }
}
