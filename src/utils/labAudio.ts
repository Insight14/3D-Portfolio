// Lab audio engine: loops the real /audio/bubbles.mp3 recording scaled smoothly
// by camera proximity to Mewtwo's glass tube, paired with subtle ambient hum,
// psychic pulse chime, and overload rumble + glass crack snaps.
// Off by default until toggled on by user interaction.

class LabAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bubbleAudio: HTMLAudioElement | null = null;
  private chargeAudio: HTMLAudioElement | null = null;
  private blastAudio: HTMLAudioElement | null = null;
  private breachTimers: number[] = [];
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

  private ensureBreachAudio() {
    if (typeof Audio === 'undefined') return;
    if (!this.chargeAudio) {
      const charge = new Audio('/audio/energy-charge.mp3');
      charge.preload = 'auto';
      charge.volume = 0.92;
      this.chargeAudio = charge;
    }
    if (!this.blastAudio) {
      const blast = new Audio('/audio/blast.mp3');
      blast.preload = 'auto';
      blast.volume = 1.0;
      this.blastAudio = blast;
    }
  }

  stopBreachAudio() {
    this.breachTimers.forEach((id) => window.clearTimeout(id));
    this.breachTimers = [];
    if (this.chargeAudio) {
      this.chargeAudio.pause();
      this.chargeAudio.currentTime = 0;
    }
    if (this.blastAudio) {
      this.blastAudio.pause();
      this.blastAudio.currentTime = 0;
    }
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

    // Play looping real bubble recording & preload breach SFX MP3s
    const bubble = this.ensureBubbleAudio();
    this.ensureBreachAudio();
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
    this.stopBreachAudio();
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

  playCoverLift() {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playBreachSequence() {
    this.stopBreachAudio();
    if (!this.enabled) return;
    this.ensureBreachAudio();

    // Schedule real MP3 energy charge (3.02s) during bubble buildup + real blast MP3 (6.6s) at detonation!
    // Trigger charge right when bubble begins (9.15s) and overlap peak right before blast (11.18s -> 14.2s)
    const chargeTimer1 = window.setTimeout(() => {
      if (!this.enabled || !this.chargeAudio) return;
      this.chargeAudio.currentTime = 0;
      this.chargeAudio.volume = 0.85;
      this.chargeAudio.play().catch(() => {});
    }, 9150);
    const chargeTimer2 = window.setTimeout(() => {
      if (!this.enabled) return;
      const peakCharge = new Audio('/audio/energy-charge.mp3');
      peakCharge.volume = 1.0;
      peakCharge.play().catch(() => {});
    }, 11180);
    const blastTimer = window.setTimeout(() => {
      if (!this.enabled || !this.blastAudio) return;
      if (this.chargeAudio) {
        this.chargeAudio.pause();
        this.chargeAudio.currentTime = 0;
      }
      this.blastAudio.currentTime = 0;
      this.blastAudio.volume = 1.0;
      this.blastAudio.play().catch(() => {});
    }, 14200);
    this.breachTimers.push(chargeTimer1, chargeTimer2, blastTimer);

    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const master = this.masterGain;
    const now = ctx.currentTime;

    const noiseBurst = (offset: number, dur: number, filterFreq: number, filterType: BiquadFilterType, vol: number) => {
      const t = now + offset;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.value = filterFreq;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(flt).connect(g).connect(master);
      src.start(t);
    };

    // Heavy red button lock clunk
    noiseBurst(0, 0.08, 600, 'lowpass', 0.65);

    // 0 -> 6s escalating quake rumble + alarm pulse
    const rumble = ctx.createOscillator();
    const rumbleLp = ctx.createBiquadFilter();
    const rumbleGain = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(34, now);
    rumble.frequency.exponentialRampToValueAtTime(76, now + 5.95);
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.setValueAtTime(90, now);
    rumbleLp.frequency.exponentialRampToValueAtTime(360, now + 5.95);
    rumbleGain.gain.setValueAtTime(0.04, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.75, now + 5.95);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 6.2);
    rumble.connect(rumbleLp).connect(rumbleGain).connect(master);
    rumble.start(now);
    rumble.stop(now + 6.25);

    // Accelerating glass fractures
    [1.1, 2.2, 3.1, 3.9, 4.55, 5.1, 5.5, 5.8].forEach((off, i) => {
      noiseBurst(off, 0.09, 1700 + i * 260, 'highpass', 0.25 + i * 0.05);
    });

    // 6.0s MASSIVE GLASS SHATTER + ARMOR BLAST
    noiseBurst(6.0, 0.85, 2200, 'highpass', 1.15);
    noiseBurst(6.0, 0.9, 280, 'lowpass', 1.25);

    // 9.0s EYES GLOW psychic chime
    const eye = ctx.createOscillator();
    const eyeG = ctx.createGain();
    eye.type = 'sine';
    eye.frequency.setValueAtTime(280, now + 9.0);
    eye.frequency.exponentialRampToValueAtTime(1120, now + 9.6);
    eyeG.gain.setValueAtTime(0.001, now + 9.0);
    eyeG.gain.linearRampToValueAtTime(0.55, now + 9.15);
    eyeG.gain.exponentialRampToValueAtTime(0.001, now + 10.6);
    eye.connect(eyeG).connect(master);
    eye.start(now + 9.0);
    eye.stop(now + 10.65);

    // 15.8s subtle sonic whoosh as Mewtwo shoots away into Dallas skyline
    noiseBurst(15.75, 1.6, 650, 'bandpass', 0.65);
  }
}

export const labAudio = new LabAudioEngine();
