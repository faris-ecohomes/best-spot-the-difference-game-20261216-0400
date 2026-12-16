// Harbor sounds, synthesized — no audio files, no network.
//
// A find is a bright plink that climbs with your chain, a miss is a low
// splash, a tide shift rings the harbor bell, and a cleared harbor gets a
// small foghorn-and-bells salute. Everything is oscillators and filtered
// noise through one master gain the M key can mute.

export class HarborSound {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensure() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      this.context = new AudioCtor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume();
    return this.context;
  }

  tone(freq, seconds, type = 'sine', gain = 0.25, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(amp).connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  noise(seconds, filterFreq, gain = 0.2) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    source.connect(filter).connect(amp).connect(this.master);
    source.start();
  }

  found(chain) {
    const base = 660 * Math.pow(1.059, Math.min(chain, 8));
    this.tone(base, 0.22, 'sine', 0.28);
    this.tone(base * 1.5, 0.3, 'sine', 0.18, 0.07);
  }

  missed() {
    this.noise(0.35, 700, 0.22);
    this.tone(140, 0.3, 'triangle', 0.2);
  }

  submerged() {
    this.noise(0.5, 420, 0.25);
    this.tone(96, 0.45, 'sine', 0.22);
  }

  tideBell() {
    this.tone(523, 0.9, 'sine', 0.22);
    this.tone(784, 0.7, 'sine', 0.1, 0.02);
    this.noise(1.1, 500, 0.07);
  }

  hint() {
    this.tone(1180, 0.35, 'sine', 0.16);
    this.tone(1560, 0.4, 'sine', 0.12, 0.1);
  }

  cleared() {
    this.tone(196, 0.8, 'triangle', 0.3);
    this.tone(392, 0.9, 'triangle', 0.22, 0.12);
    [523, 659, 784, 1046].forEach((freq, i) => this.tone(freq, 0.5, 'sine', 0.2, 0.25 + i * 0.13));
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
