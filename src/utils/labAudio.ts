// Lightweight synthesized ambient lab hum, proximity-scaled bubble effects,
// psychic pulse chime, and overload rumble + glass crack snap.
// Off by default until toggled on by user interaction.

class LabAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bubbleBedGain: GainNode | null = null;
  private bubbleFilter: BiquadFilterNode | null = null;
  private started = false;
  private proximity = 0; // 0 = far, 1 = right against the tube glass
  private popTimer: number | null = null;

  start() {
    if (this.started) {
      this.ctx?.resume();
      this.scheduleBubblePop();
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
    g1.gain.value = 0.22;
    osc1.connect(g1).connect(master);
    osc1.start();

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 108.4;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 185;
    const g2 = ctx.createGain();
    g2.gain.value = 0.09;
    osc2.connect(filter).connect(g2).connect(master);
    osc2.start();

    // Filtered noise bed scaled dynamically by camera proximity to tube glass
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 460;
    bp.Q.value = 2.0;

    const ng = ctx.createGain();
    ng.gain.value = 0.03;
    noise.connect(bp).connect(ng).connect(master);
    noise.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.bubbleBedGain = ng;
    this.bubbleFilter = bp;
    this.started = true;
    this.scheduleBubblePop();
  }

  stop() {
    if (this.popTimer !== null) {
      window.clearTimeout(this.popTimer);
      this.popTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend();
    }
  }

  setTubeProximity(p: number) {
    this.proximity = Math.max(0, Math.min(1, p));
    if (!this.ctx || !this.bubbleBedGain || !this.bubbleFilter || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    // Scale underwater noise bed smoothly as you zoom right up to the glass
    const targetBed = 0.02 + this.proximity * this.proximity * 0.28;
    const targetFreq = 380 + this.proximity * 540;
    this.bubbleBedGain.gain.setTargetAtTime(targetBed, now, 0.1);
    this.bubbleFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
  }

  private scheduleBubblePop() {
    if (this.popTimer !== null) {
      window.clearTimeout(this.popTimer);
      this.popTimer = null;
    }
    if (!this.ctx || this.ctx.state !== 'running') return;

    // Higher proximity => more frequent, clearer bubble pops
    const minDelay = 120 + (1 - this.proximity) * 780;
    const maxDelay = 280 + (1 - this.proximity) * 1400;
    const delay = minDelay + Math.random() * (maxDelay - minDelay);

    this.popTimer = window.setTimeout(() => {
      if (this.proximity > 0.05) {
        this.playSingleBubblePop();
      }
      this.scheduleBubblePop();
    }, delay);
  }

  private playSingleBubblePop() {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 260 + Math.random() * 520;
    const dur = 0.055 + Math.random() * 0.085;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.85 + Math.random() * 0.65), now + dur);

    const vol = (0.04 + this.proximity * this.proximity * 0.34) * (0.65 + Math.random() * 0.45);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(vol, now + dur * 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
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
