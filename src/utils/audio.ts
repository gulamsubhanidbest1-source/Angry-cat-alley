/**
/**
 * Web Audio API synthesizer for Retro & Modern Arcade Alley Cat Game FX & BGM.
 * Synthesizes audio natively with zero asset latency.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled: boolean = true;
  private musicEnabled: boolean = true;
  private soundVolume: number = 0.85;
  private musicVolume: number = 0.45;
  private bgmInterval: number | null = null;
  private bgmStep: number = 0;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private lastFootstepTime: number = 0;
  private lastMeowTime: number = 0;
  private lastBarkTime: number = 0;

  constructor() {
    // AudioContext will be initialized on first user interaction
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.updateVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setSettings(sound: boolean, music: boolean, sVol: number, mVol: number) {
    this.soundEnabled = sound;
    this.musicEnabled = music;
    this.soundVolume = sVol;
    this.musicVolume = mVol;
    this.updateVolumes();

    if (!music && this.bgmInterval) {
      this.stopBGM();
    } else if (music && !this.bgmInterval && this.ctx) {
      this.startBGM();
    }
  }

  private updateVolumes() {
    if (!this.ctx) return;
    if (this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(this.soundEnabled ? this.soundVolume : 0, this.ctx.currentTime);
    }
    if (this.musicGain) {
      this.musicGain.gain.setValueAtTime(this.musicEnabled ? this.musicVolume : 0, this.ctx.currentTime);
    }
  }

  // --- CAT MEOWS & EXPRESSIONS ---

  public playMeow(style: 'triumphant' | 'angry' | 'chirp' | 'screech' | 'high' | 'low' = 'triumphant') {
    const s = style === 'high' ? 'chirp' : style === 'low' ? 'screech' : style;
    this.playCatKillMeow(s as any);
  }

  /**
   * Cat Meow every time the cat catches/kills a rat!
   * Realistically shaped vocal envelope with pitch ramp & harmonic formant.
   */
  public playCatKillMeow(style: 'triumphant' | 'angry' | 'chirp' | 'screech' = 'triumphant') {
    if (!this.soundEnabled) return;
    const now = performance.now();
    if (now - this.lastMeowTime < 180) return; // Prevent audio overload
    this.lastMeowTime = now;

    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const dur = style === 'chirp' ? 0.2 : style === 'screech' ? 0.45 : 0.38;

    // Primary vocal formant (meow body)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const formantFilter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';

    let startFreq = 420;
    let peakFreq = 780;
    let endFreq = 340;

    if (style === 'angry') {
      startFreq = 540;
      peakFreq = 920;
      endFreq = 260;
    } else if (style === 'screech') {
      startFreq = 620;
      peakFreq = 1250;
      endFreq = 480;
    } else if (style === 'chirp') {
      startFreq = 580;
      peakFreq = 950;
      endFreq = 600;
    }

    // "Mee-oww" pitch curve
    osc1.frequency.setValueAtTime(startFreq, t);
    osc1.frequency.exponentialRampToValueAtTime(peakFreq, t + dur * 0.35);
    osc1.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

    osc2.frequency.setValueAtTime(startFreq * 1.5, t);
    osc2.frequency.exponentialRampToValueAtTime(peakFreq * 1.5, t + dur * 0.35);
    osc2.frequency.exponentialRampToValueAtTime(endFreq * 1.5, t + dur);

    // Vocal throat filter
    formantFilter.type = 'bandpass';
    formantFilter.frequency.setValueAtTime(850, t);
    formantFilter.frequency.linearRampToValueAtTime(1600, t + dur * 0.4);
    formantFilter.frequency.exponentialRampToValueAtTime(700, t + dur);
    formantFilter.Q.setValueAtTime(3.8, t);

    // Volume envelope
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.48, t + dur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc1.connect(formantFilter);
    osc2.connect(formantFilter);
    formantFilter.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur);
    osc2.stop(t + dur);

    // Add subtle hiss crunch
    if (style === 'angry' || style === 'screech') {
      this.playHissSnarl(0.2);
    }
  }

  /** Subtle cat hiss undertone */
  private playHissSnarl(duration: number = 0.25) {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3200, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(t);
    noise.stop(t + duration);
  }

  // --- DOG SFX ---

  /** Gruff Dog Bark */
  public playDogBark() {
    if (!this.soundEnabled) return;
    const now = performance.now();
    if (now - this.lastBarkTime < 240) return;
    this.lastBarkTime = now;

    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const dur = 0.28;

    // Low throat rumble
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + dur);

    // Mid bark tone
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(280, t);
    osc2.frequency.exponentialRampToValueAtTime(110, t + dur);

    // Bark noise burst
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, t);
    filter.Q.setValueAtTime(2, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);

    osc.connect(gain);
    osc2.connect(gain);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc2.start(t);
    noise.start(t);
    osc.stop(t + dur);
    osc2.stop(t + dur);
    noise.stop(t + 0.15);
  }

  /** Dog Growl */
  public playDogGrowl() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const dur = 0.5;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.linearRampToValueAtTime(110, t + 0.25);
    osc.frequency.linearRampToValueAtTime(70, t + dur);

    // Modulator for guttural vibration
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(28, t);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(25, t);
    lfo.connect(osc.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    lfo.start(t);
    osc.start(t);
    lfo.stop(t + dur);
    osc.stop(t + dur);
  }

  // --- HUMAN SFX ---

  /** Human "Shoo Cat!" voice shout / exclamation */
  public playHumanShoo() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const dur = 0.32;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.linearRampToValueAtTime(340, t + 0.1);
    osc.frequency.exponentialRampToValueAtTime(160, t + dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, t);
    filter.Q.setValueAtTime(3.5, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + dur);
  }

  // --- STANDARD GAME FX ---

  /** Paw patter on alley pavement */
  public playPawPatter() {
    if (!this.soundEnabled) return;
    const now = performance.now();
    if (now - this.lastFootstepTime < 140) return;
    this.lastFootstepTime = now;

    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(80 + Math.random() * 30, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.04);

    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  /** Pounce Spring Leap whoosh */
  public playPounceLeap(isRage: boolean = false) {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const dur = 0.25;

    const osc = this.ctx.createOscillator();
    osc.type = isRage ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isRage ? 320 : 180, t);
    osc.frequency.exponentialRampToValueAtTime(isRage ? 950 : 560, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(isRage ? 0.5 : 0.28, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur);

    this.playSlash(1.1, isRage);
  }

  /** Satisfying Bite & Munch Crunch on catching rat */
  public playBiteCrunch() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.09);

    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  /** Fast claw swipe whoosh with pitched slice */
  public playSlash(intensity: number = 1.0, isRage: boolean = false) {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const dur = isRage ? 0.22 : 0.14;

    const bufferSize = this.ctx.sampleRate * dur;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isRage ? 1800 : 1200 + intensity * 400, t);
    filter.frequency.exponentialRampToValueAtTime(isRage ? 400 : 250, t + dur);
    filter.Q.setValueAtTime(3.5, t);

    const osc = this.ctx.createOscillator();
    osc.type = isRage ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isRage ? 880 : 540, t);
    osc.frequency.exponentialRampToValueAtTime(isRage ? 160 : 120, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(isRage ? 0.6 : 0.35 * intensity, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    noise.connect(filter);
    filter.connect(gain);
    osc.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(t);
    osc.start(t);
    noise.stop(t + dur);
    osc.stop(t + dur);
  }

  /** Rat catch / squeak + MEOW triggered */
  public playRatCatch(ratType: string = 'common') {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    this.playBiteCrunch();

    // Trigger cat kill meow as requested!
    this.playCatKillMeow(ratType === 'chonky_boss' ? 'angry' : 'triumphant');

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (ratType === 'chonky_boss') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(700, t);
      osc.frequency.exponentialRampToValueAtTime(200, t + 0.25);
      gain.gain.setValueAtTime(0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.25);
    } else if (ratType === 'golden') {
      this.playChime();
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1700, t);
      osc.frequency.linearRampToValueAtTime(2900, t + 0.05);
      osc.frequency.exponentialRampToValueAtTime(950, t + 0.16);

      gain.gain.setValueAtTime(0.38, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.16);
    }
  }

  /** Combo chime scaling up in pitch */
  public playCombo(comboCount: number) {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
    const noteIdx = Math.min(notes.length - 1, (comboCount - 1) % notes.length);
    const baseFreq = notes[noteIdx] * (comboCount > 10 ? 1.5 : 1.0);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.linearRampToValueAtTime(baseFreq * 1.15, t + 0.12);

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  /** Angry cat hiss / roar when entering Fury Mode */
  public playCatRage() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const dur = 0.6;

    const bufferSize = this.ctx.sampleRate * dur;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.linearRampToValueAtTime(2800, t + 0.2);
    filter.frequency.exponentialRampToValueAtTime(600, t + dur);
    filter.Q.setValueAtTime(5, t);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.linearRampToValueAtTime(320, t + 0.2);
    osc.frequency.linearRampToValueAtTime(140, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.65, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);

    noise.connect(filter);
    filter.connect(gain);
    osc.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(t);
    osc.start(t);
    noise.stop(t + dur);
    osc.stop(t + dur);
  }

  /** Hazard hit (trash can clang / bite / broken bottle) */
  public playHazardHit() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.3);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

    const bufferSize = this.ctx.sampleRate * 0.2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.4, t);
    nGain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    noise.connect(nGain);
    nGain.connect(this.sfxGain);

    osc.start(t);
    noise.start(t);
    osc.stop(t + 0.3);
    noise.stop(t + 0.2);
  }

  /** Sparkly Powerup Jingle */
  public playPowerup() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const freqs = [440, 554.37, 659.25, 880];
    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.06);

      gain.gain.setValueAtTime(0.25, t + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.06 + 0.2);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + idx * 0.06);
      osc.stop(t + idx * 0.06 + 0.25);
    });
  }

  public playChime() {
    if (!this.soundEnabled) return;
    this.initContext();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.04);
      gain.gain.setValueAtTime(0.2, t + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + i * 0.04);
      osc.stop(t + i * 0.04 + 0.3);
    });
  }

  // --- DYNAMIC ALLEY CAT NOIR BACKGROUND MUSIC LOOP ---

  public startBGM() {
    if (!this.musicEnabled) return;
    this.initContext();
    if (this.bgmInterval) return;

    this.bgmStep = 0;
    // 124 BPM 16th note step sequencer
    const intervalMs = (60 / 124 / 4) * 1000;
    this.bgmInterval = window.setInterval(() => {
      this.tickBGM();
    }, intervalMs);
  }

  public stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  private tickBGM() {
    if (!this.musicEnabled || !this.ctx || !this.musicGain) return;
    const step = this.bgmStep % 32;
    this.bgmStep++;

    const t = this.ctx.currentTime;

    // 1. Kick Drum (Punchy Low Thump)
    if (step % 8 === 0 || step === 10 || step === 26) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      gain.gain.setValueAtTime(0.38, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.11);
    }

    // 2. Snare / Rimshot (Crisp Street Percussion)
    if (step === 4 || step === 12 || step === 20 || step === 28) {
      const bufferSize = this.ctx.sampleRate * 0.07;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1400, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      noise.start(t);
      noise.stop(t + 0.07);
    }

    // 3. Hi-Hats (Jazzy Swing Rhythm)
    if (step % 2 === 0 || (step % 4 === 3 && Math.random() > 0.4)) {
      const bufferSize = this.ctx.sampleRate * 0.025;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7500, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(step % 4 === 2 ? 0.12 : 0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      noise.start(t);
      noise.stop(t + 0.025);
    }

    // 4. Walking Bassline (Street Noir Funk)
    const bassline = [
      110.0, 110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 123.47,
      110.0, 110.0, 146.83, 164.81, 196.00, 164.81, 146.83, 130.81,
    ];
    if (step % 2 === 0) {
      const idx = Math.floor(step / 2) % bassline.length;
      const freq = bassline[idx];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.13);
    }

    // 5. Electric Organ / Rhodes Chord Stabs (Alley Cat Vibe)
    if (step === 0 || step === 14 || step === 16 || step === 28) {
      const chord = step < 16 ? [220, 261.63, 329.63, 392] : [196, 246.94, 293.66, 349.23];
      chord.forEach((freq) => {
        if (!this.ctx || !this.musicGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.28);
      });
    }
  }
}

export const sound = new SoundEngine();
