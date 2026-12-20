// Lab audio engine: loops the real /audio/bubbles.mp3 recording scaled smoothly
// by camera proximity to Mewtwo's glass tube, paired with subtle ambient hum,
// psychic pulse chime, and overload rumble + glass crack snaps.
// Off by default until toggled on by user interaction.

class LabAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bubbleAudio: HTMLAudioElement | null = null;
  private started = false;
  private enabled = false;
  private proximity = 0; // 0 = far, 1 = right against the tube glass

  private ensureBubbleAudio() {
    if (!this.bubbleAudio && typeof Audio !== 'undefined') {
      const audio = new Audio('/audio/bubbles.mp3');
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      this.bubbleAudio = audio;
    }
    return this.bubbleAudio;
  }

  private applyBubbleVolume() {
    if (!this.bubbleAudio) return;
    if (!this.enabled) {
      this.bubbleAudio.volume = 0;
      return;
    }
    // Smooth perceptual curve: gentle whisper from afar, rich & clear right against the glass
    const vol = Math.pow(this.proximity, 1.35) * 0.92;
    this.bubbleAudio.volume = Math.max(0, Math.min(1, vol));
  }

  start() {
    this.enabled = true;

    // Play looping real bubble recording
    const bubble = this.ensureBubbleAudio();
    if (bubble) {
      this.applyBubbleVolume();
      bubble.play().catch(() => {
        // Ignore autoplay rejection if browser blocks prior to gesture
      });
    }

    if (this.started) {
      this.ctx?.resume();
      return;
    }

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.14;
    master.connect(ctx.destination);

    // Subtle deep lab drone
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 54;
    const g1 = ctx.createGain();
    g1.gain.value = 0.2;
    osc1.connect(g1).connect(master);
    osc1.start();

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 108.4;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 185;
    const g2 = ctx.createGain();
    g2.gain.value = 0.08;
    osc2.connect(filter).connect(g2).connect(master);
    osc2.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.started = true;
  }

  stop() {
    this.enabled = false;
    if (this.bubbleAudio) {
      this.bubbleAudio.pause();
      this.bubbleAudio.volume = 0;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend();
    }
  }

  setTubeProximity(p: number) {
    this.proximity = Math.max(0, Math.min(1, p));
    this.applyBubbleVolume();
  }

  playPsychicChime() {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(110, now + 1.0);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.15);
  }

  playOverloadEffect() {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Deep sub psychic surge
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(120, now);
    lp.frequency.exponentialRampToValueAtTime(700, now + 1.4);
    lp.frequency.exponentialRampToValueAtTime(90, now + 2.95);
    sub.frequency.setValueAtTime(48, now);
    sub.frequency.linearRampToValueAtTime(92, now + 1.6);
    sub.frequency.exponentialRampToValueAtTime(40, now + 2.95);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.38, now + 0.18);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.95);
    sub.connect(lp).connect(subGain).connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 3.0);

    // Subtle glass crack snaps at 0.35s, 0.95s, 1.6s
    [0.35, 0.95, 1.6].forEach((offset) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const len = Math.floor(this.ctx.sampleRate * 0.06);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.2));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800 + Math.random() * 900;
      const g = this.ctx.createGain();
      g.gain.value = 0.45;
      src.connect(hp).connect(g).connect(this.masterGain);
      src.start(t);
    });
  }
}

export const labAudio = new LabAudioEngine();
