export class HarborSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private oceanGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private deepFilter: BiquadFilterNode | null = null;
  private deepGain: GainNode | null = null;
  private enabled = false;

  private initContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    // Procedural pink/brown noise buffer for ocean surf, rain, and submerged resonance
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const createLoop = (type: BiquadFilterType, freq: number, q: number, initialGain: number) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = initialGain;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
      return { filter, gain };
    };

    const ocean = createLoop('lowpass', 360, 0.9, 0.28);
    const rain = createLoop('bandpass', 1850, 0.65, 0.01);
    const deep = createLoop('lowpass', 135, 1.4, 0.01);

    this.ctx = ctx;
    this.masterGain = master;
    this.oceanFilter = ocean.filter;
    this.oceanGain = ocean.gain;
    this.rainFilter = rain.filter;
    this.rainGain = rain.gain;
    this.deepFilter = deep.filter;
    this.deepGain = deep.gain;
  }

  public async setEnabled(next: boolean): Promise<boolean> {
    this.enabled = next;
    if (next) {
      this.initContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(next ? 0.42 : 0.0001, now, 0.18);
    }
    return this.enabled;
  }

  public updateScrollMood(progress: number): void {
    if (!this.ctx || !this.enabled || !this.oceanGain || !this.oceanFilter || !this.rainGain || !this.rainFilter || !this.deepGain || !this.deepFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    const storm = Math.max(0, 1 - Math.abs(progress - 0.34) / 0.22);
    const underwater = Math.max(0, 1 - Math.abs(progress - 0.67) / 0.20);
    const dawn = Math.max(0, (progress - 0.8) / 0.2);

    this.oceanFilter.frequency.setTargetAtTime(320 + storm * 420 - underwater * 180, now, 0.25);
    this.oceanGain.gain.setTargetAtTime(0.24 + storm * 0.26 - underwater * 0.14 - dawn * 0.06, now, 0.25);

    this.rainFilter.frequency.setTargetAtTime(1600 + storm * 950, now, 0.25);
    this.rainGain.gain.setTargetAtTime(0.01 + storm * 0.32 * (1 - underwater), now, 0.25);

    this.deepFilter.frequency.setTargetAtTime(110 + underwater * 60, now, 0.25);
    this.deepGain.gain.setTargetAtTime(0.01 + underwater * 0.48, now, 0.25);
  }

  public playBellStrike(): void {
    if (!this.ctx || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const baseFreq = 196; // G3 bronze bell fundamental
    const partials: Array<[number, number, number]> = [
      [0.5, 0.28, 5.2],
      [1.0, 0.36, 4.4],
      [1.19, 0.18, 3.2],
      [2.0, 0.15, 2.5],
      [2.42, 0.1, 1.9],
      [3.01, 0.07, 1.4],
    ];

    for (const [ratio, amp, decay] of partials) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + decay + 0.08);
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
