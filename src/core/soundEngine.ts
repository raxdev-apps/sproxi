export type SoundName =
  | 'tap'
  | 'happy'
  | 'eat'
  | 'bubblePop'
  | 'coin'
  | 'levelUp'
  | 'sleep'
  | 'sniffle'
  | 'focusDone'
  | 'cameraShutter'
  | 'combo'
  | 'miss'
  | 'star'
  | 'jump';

export type AmbientSoundId = 'off' | 'rain' | 'hearth' | 'meadow' | 'chimes';

export const AMBIENT_SOUND_ORDER: AmbientSoundId[] = ['off', 'rain', 'hearth', 'meadow', 'chimes'];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientMode: AmbientSoundId = 'off';
  private ambientMasterGain: GainNode | null = null;
  private ambientStopFns: (() => void)[] = [];
  private ambientTimers: number[] = [];

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.teardownAmbientNodes();
    } else if (this.ambientMode !== 'off') {
      this.startAmbientNodes(this.ambientMode);
    }
  }

  getAmbient(): AmbientSoundId {
    return this.ambientMode;
  }

  setAmbient(mode: AmbientSoundId) {
    this.ambientMode = mode;
    this.teardownAmbientNodes();
    if (mode !== 'off' && !this.muted) {
      this.startAmbientNodes(mode);
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.ctx = new Ctx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private teardownAmbientNodes() {
    for (const id of this.ambientTimers) {
      window.clearInterval(id);
      window.clearTimeout(id);
    }
    this.ambientTimers = [];

    const prevGain = this.ambientMasterGain;
    const stopFns = this.ambientStopFns;
    this.ambientMasterGain = null;
    this.ambientStopFns = [];

    if (prevGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        prevGain.gain.cancelScheduledValues(now);
        prevGain.gain.setValueAtTime(Math.max(0.0001, prevGain.gain.value), now);
        prevGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      } catch {
        // Ignore fade teardown errors
      }
      window.setTimeout(() => {
        for (const fn of stopFns) {
          try {
            fn();
          } catch {
            // Ignore cleanup errors
          }
        }
        try {
          prevGain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }, 280);
    } else {
      for (const fn of stopFns) {
        try {
          fn();
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  }

  private createNoiseBuffer(ctx: AudioContext, kind: 'pink' | 'brown', seconds = 4): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buffer.getChannelData(0);

    if (kind === 'pink') {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.153852;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    } else {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        out[i] = last * 1.8;
      }
    }

    // Smooth crossfade at loop seam so looping is seamless
    const seam = Math.min(2048, Math.floor(length / 8));
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      out[length - seam + i] = out[length - seam + i] * (1 - t) + out[i] * t;
    }

    return buffer;
  }

  private startAmbientNodes(mode: Exclude<AmbientSoundId, 'off'>) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(1.0, now + 0.45);
    master.connect(ctx.destination);
    this.ambientMasterGain = master;

    if (mode === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 4);
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 280;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1750;

      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.24;

      // Gentle rain swell LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 0.05;
      lfo.connect(lfoGain);
      lfoGain.connect(bedGain.gain);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(bedGain);
      bedGain.connect(master);

      src.start(now);
      lfo.start(now);
      this.ambientStopFns.push(() => {
        src.stop();
        lfo.stop();
        src.disconnect();
        lfo.disconnect();
      });
    } else if (mode === 'hearth') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 4);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 240;

      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.28;

      src.connect(lp);
      lp.connect(bedGain);
      bedGain.connect(master);
      src.start(now);

      this.ambientStopFns.push(() => {
        src.stop();
        src.disconnect();
      });

      // Warm cozy crackle pops
      const crackleBuf = this.createNoiseBuffer(ctx, 'pink', 0.12);
      const scheduleCrackle = () => {
        if (this.ambientMode !== 'hearth' || this.muted || !this.ambientMasterGain) return;
        const cNow = ctx.currentTime;
        const pop = ctx.createBufferSource();
        pop.buffer = crackleBuf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1600 + Math.random() * 2200;
        bp.Q.value = 2.4;

        const g = ctx.createGain();
        const peak = 0.05 + Math.random() * 0.09;
        const dur = 0.02 + Math.random() * 0.035;
        g.gain.setValueAtTime(0.0001, cNow);
        g.gain.linearRampToValueAtTime(peak, cNow + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, cNow + dur);

        pop.connect(bp);
        bp.connect(g);
        g.connect(master);
        pop.start(cNow);
        pop.stop(cNow + dur + 0.01);

        const nextDelay = 240 + Math.random() * 760;
        const tId = window.setTimeout(scheduleCrackle, nextDelay);
        this.ambientTimers.push(tId);
      };
      const initId = window.setTimeout(scheduleCrackle, 350);
      this.ambientTimers.push(initId);
    } else if (mode === 'meadow') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 4);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 540;
      bp.Q.value = 0.7;

      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.12;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain);
      lfoGain.connect(bedGain.gain);

      src.connect(bp);
      bp.connect(bedGain);
      bedGain.connect(master);
      src.start(now);
      lfo.start(now);

      this.ambientStopFns.push(() => {
        src.stop();
        lfo.stop();
        src.disconnect();
        lfo.disconnect();
      });

      // Soft garden songbird chirps & distant breeze notes
      const birdNotes = [1046.5, 1174.66, 1318.51, 1567.98, 1760];
      const scheduleBird = () => {
        if (this.ambientMode !== 'meadow' || this.muted || !this.ambientMasterGain) return;
        const cNow = ctx.currentTime;
        const base = birdNotes[Math.floor(Math.random() * birdNotes.length)];
        const chirps = Math.random() > 0.45 ? 2 : 1;
        for (let i = 0; i < chirps; i++) {
          const t0 = cNow + i * 0.14;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base, t0);
          osc.frequency.exponentialRampToValueAtTime(base * (i === 0 ? 1.18 : 0.94), t0 + 0.11);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.028, t0 + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
          osc.connect(g);
          g.connect(master);
          osc.start(t0);
          osc.stop(t0 + 0.15);
        }
        const tId = window.setTimeout(scheduleBird, 2200 + Math.random() * 3200);
        this.ambientTimers.push(tId);
      };
      const initId = window.setTimeout(scheduleBird, 900);
      this.ambientTimers.push(initId);
    } else if (mode === 'chimes') {
      // Cozy pentatonic Rhodes / kalimba ambient swells for Focus & Sleep
      const chords = [
        [261.63, 329.63, 392.0, 523.25], // Cmaj
        [220.0, 293.66, 392.0, 440.0], // Am7/sus
        [174.61, 261.63, 329.63, 440.0], // Fmaj7
        [196.0, 293.66, 392.0, 493.88], // G6
      ];
      let step = 0;

      const playSwell = () => {
        if (this.ambientMode !== 'chimes' || this.muted || !this.ambientMasterGain) return;
        const cNow = ctx.currentTime;
        const chord = chords[step % chords.length];
        step += 1;

        chord.forEach((freq, idx) => {
          const t0 = cNow + idx * 0.16;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = idx === 3 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, t0);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 1100;

          const vol = idx === 0 ? 0.032 : 0.024;
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(vol, t0 + 0.45);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.1);

          osc.connect(lp);
          lp.connect(g);
          g.connect(master);
          osc.start(t0);
          osc.stop(t0 + 3.2);
        });
      };

      playSwell();
      const id = window.setInterval(playSwell, 3600);
      this.ambientTimers.push(id);
    }
  }

  play(name: SoundName) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (name) {
      case 'tap': {
        this.tone(ctx, 440, 620, 0.08, 'sine', 0.12, now);
        break;
      }
      case 'jump': {
        this.tone(ctx, 320, 680, 0.12, 'sine', 0.11, now);
        break;
      }
      case 'star': {
        this.tone(ctx, 783.99, 783.99, 0.08, 'triangle', 0.11, now);
        this.tone(ctx, 1046.5, 1046.5, 0.11, 'sine', 0.11, now + 0.06);
        this.tone(ctx, 1567.98, 1567.98, 0.18, 'triangle', 0.1, now + 0.12);
        break;
      }
      case 'happy': {
        this.tone(ctx, 523.25, 587.33, 0.09, 'sine', 0.13, now);
        this.tone(ctx, 659.25, 783.99, 0.12, 'triangle', 0.12, now + 0.07);
        this.tone(ctx, 1046.5, 1046.5, 0.16, 'sine', 0.09, now + 0.16);
        break;
      }
      case 'eat': {
        this.tone(ctx, 290, 420, 0.06, 'triangle', 0.12, now);
        this.tone(ctx, 320, 470, 0.06, 'triangle', 0.12, now + 0.09);
        this.tone(ctx, 480, 640, 0.1, 'sine', 0.1, now + 0.18);
        break;
      }
      case 'bubblePop': {
        this.tone(ctx, 360, 880, 0.09, 'sine', 0.12, now);
        this.tone(ctx, 480, 980, 0.07, 'sine', 0.09, now + 0.08);
        break;
      }
      case 'coin': {
        this.tone(ctx, 987.77, 987.77, 0.07, 'sine', 0.11, now);
        this.tone(ctx, 1318.51, 1318.51, 0.18, 'triangle', 0.11, now + 0.07);
        break;
      }
      case 'levelUp': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
          this.tone(ctx, n, n, 0.16, 'triangle', 0.12, now + i * 0.09);
        });
        break;
      }
      case 'sleep': {
        this.tone(ctx, 440, 330, 0.25, 'sine', 0.08, now);
        this.tone(ctx, 330, 261.63, 0.35, 'sine', 0.07, now + 0.22);
        break;
      }
      case 'sniffle': {
        this.tone(ctx, 310, 240, 0.12, 'sine', 0.08, now);
        this.tone(ctx, 240, 210, 0.15, 'triangle', 0.07, now + 0.13);
        break;
      }
      case 'focusDone': {
        const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
        chord.forEach((n, i) => {
          this.tone(ctx, n, n, 0.35, 'sine', 0.09, now + i * 0.06);
        });
        break;
      }
      case 'cameraShutter': {
        this.tone(ctx, 1200, 320, 0.04, 'square', 0.06, now);
        this.tone(ctx, 740, 420, 0.05, 'triangle', 0.07, now + 0.05);
        break;
      }
      case 'combo': {
        this.tone(ctx, 660, 880, 0.08, 'sine', 0.11, now);
        break;
      }
      case 'miss': {
        this.tone(ctx, 220, 155, 0.14, 'sawtooth', 0.06, now);
        break;
      }
    }
  }

  private tone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number,
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (startFreq !== endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}

export const soundEngine = new SoundEngine();
