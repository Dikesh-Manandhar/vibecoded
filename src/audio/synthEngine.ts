import { SYNTH_TRACKS, SynthTrack } from './tracks';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SynthwaveAudioEngine {
  private ctx: AudioContext | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private currentTrackIndex = 0;
  private musicVolume = 0.65;
  private sfxEnabled = true;

  private currentStep = 0;
  private nextNoteTime = 0;
  private schedulerTimer: number | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.2;
      compressor.connect(ctx.destination);
      this.masterCompressor = compressor;

      const musicGain = ctx.createGain();
      musicGain.gain.value = this.musicVolume;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      musicGain.connect(analyser);
      analyser.connect(compressor);

      // Stereo-ish synthwave echo bus
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.28;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2600;
      delay.connect(delayFilter);
      delayFilter.connect(feedback);
      feedback.connect(delay);
      delayFilter.connect(musicGain);

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = this.sfxEnabled ? 0.55 : 0;
      sfxGain.connect(compressor);

      this.musicGain = musicGain;
      this.analyser = analyser;
      this.delayNode = delay;
      this.delayFeedback = feedback;
      this.sfxGain = sfxGain;
      this.noiseBuffer = this.createNoiseBuffer(ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public getTrack(): SynthTrack {
    return SYNTH_TRACKS[this.currentTrackIndex] ?? SYNTH_TRACKS[0];
  }

  public getTrackIndex(): number {
    return this.currentTrackIndex;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.03);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.55 : 0, this.ctx.currentTime, 0.02);
    }
  }

  public startMusic(trackIndex?: number): void {
    const ctx = this.ensureContext();
    if (typeof trackIndex === 'number') {
      this.currentTrackIndex = ((trackIndex % SYNTH_TRACKS.length) + SYNTH_TRACKS.length) % SYNTH_TRACKS.length;
      this.currentStep = 0;
    }
    if (this.isPlaying) {
      if (typeof trackIndex === 'number') {
        this.nextNoteTime = ctx.currentTime + 0.04;
      }
      return;
    }
    this.isPlaying = true;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.schedulerTimer = window.setInterval(() => this.scheduleLoop(), 25);
  }

  public pauseMusic(): void {
    this.isPlaying = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  public selectTrack(index: number, autoPlay = true): void {
    this.currentTrackIndex = ((index % SYNTH_TRACKS.length) + SYNTH_TRACKS.length) % SYNTH_TRACKS.length;
    this.currentStep = 0;
    if (autoPlay) {
      this.startMusic(this.currentTrackIndex);
    }
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): void {
    if (!this.analyser || !this.isPlaying) {
      target.fill(0);
      return;
    }
    this.analyser.getByteFrequencyData(target);
  }

  private scheduleLoop(): void {
    if (!this.ctx || !this.isPlaying) return;
    const lookahead = 0.11;
    const track = this.getTrack();
    const secondsPer16th = 60 / track.bpm / 4;

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.currentStep, this.nextNoteTime, secondsPer16th, track);
      this.nextNoteTime += secondsPer16th;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number, track: SynthTrack): void {
    if (!this.ctx || !this.musicGain) return;

    const barIndex = Math.floor(step / 16);
    const stepInBar = step % 16;

    // 1. Driving Analog Bass
    const bassMidi = track.bassSequence[step];
    if (bassMidi > 0) {
      this.triggerBass(midiToFreq(bassMidi), time, stepDur * 0.88);
    }

    // 2. Warm Juno Poly-Pad on beat 1 of each bar
    if (stepInBar === 0) {
      const chord = track.padChords[barIndex];
      this.triggerPadChord(chord, time, stepDur * 15.6);
    }

    // 3. Shimmering Arpeggio accent
    if (stepInBar % 2 === 1 && track.groove !== 'dreamwave') {
      const chord = track.padChords[barIndex];
      const arpNote = chord[0] + track.arpOffsets[(stepInBar >> 1) % track.arpOffsets.length] + 12;
      this.triggerArp(midiToFreq(arpNote), time, stepDur * 1.1);
    }

    // 4. Expressive Synthwave Lead
    const leadMidi = track.leadSequence[step];
    if (leadMidi > 0) {
      this.triggerLead(midiToFreq(leadMidi), time, stepDur * 1.9);
    }

    // 5. 80s Drum Machine (Punchy Kick + Gated Reverb Snare + Crisp Hats)
    if (stepInBar === 0 || stepInBar === 4 || stepInBar === 8 || stepInBar === 12) {
      this.triggerKick(time);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      this.triggerGatedSnare(time);
    }
    if (
      (track.groove === 'arcade' && stepInBar % 2 === 1) ||
      (track.groove === 'outrun' && stepInBar % 2 === 0) ||
      (track.groove === 'dreamwave' && (stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14))
    ) {
      this.triggerHiHat(time, stepInBar % 4 === 2 ? 0.09 : 0.045);
    }
  }

  private triggerBass(freq: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const oscSub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(1150, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    oscSub.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    oscSub.start(time);
    osc.stop(time + dur + 0.02);
    oscSub.stop(time + dur + 0.02);
  }

  private triggerPadChord(notes: number[], time: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, time);
    filter.frequency.linearRampToValueAtTime(1550, time + dur * 0.5);
    filter.frequency.linearRampToValueAtTime(840, time + dur);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.001, time);
    chordGain.gain.linearRampToValueAtTime(0.075, time + 0.28);
    chordGain.gain.setValueAtTime(0.068, time + dur - 0.3);
    chordGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    filter.connect(chordGain);
    chordGain.connect(this.musicGain);

    for (const midi of notes) {
      const freq = midiToFreq(midi);
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq * 0.996, time);
      oscB.frequency.setValueAtTime(freq * 1.004, time);
      oscA.connect(filter);
      oscB.connect(filter);
      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + dur + 0.04);
      oscB.stop(time + dur + 0.04);
    }
  }

  private triggerArp(freq: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicGain || !this.delayNode) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.075, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    gain.connect(this.delayNode);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerLead(freq: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicGain || !this.delayNode) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.005, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, time);
    filter.frequency.exponentialRampToValueAtTime(1250, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    gain.connect(this.delayNode);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private triggerKick(time: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);

    gain.gain.setValueAtTime(0.38, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private triggerGatedSnare(time: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(750, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.19, time);
    gain.gain.setValueAtTime(0.14, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(time);
    noise.stop(time + 0.18);
  }

  private triggerHiHat(time: number, level: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(time);
    noise.stop(time + 0.055);
  }

  // --- Retro Arcade Sound Effects ---

  public playLaser(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playInvaderHit(rowTier: number): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const baseFreq = rowTier === 0 ? 520 : rowTier <= 2 ? 400 : 310;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPlayerHit(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + 0.42);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.46);
  }

  public playUfoHit(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [880, 1174, 1567, 1760];
    notes.forEach((freq, idx) => {
      if (!this.sfxGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playWaveClear(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      if (!this.sfxGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }
}

export const synthEngine = new SynthwaveAudioEngine();
