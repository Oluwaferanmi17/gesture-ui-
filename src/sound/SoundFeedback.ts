export class SoundFeedback {
  private ctx: AudioContext | null = null;

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine') {
    try {
      const ctx  = this.getCtx();
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) {
      // AudioContext not available (e.g. before user gesture)
    }
  }

  pinch()    { this.playTone(880, 0.08, 'sine'); }
  hover()    { this.playTone(440, 0.04, 'triangle'); }
  swipe()    { this.playTone(660, 0.12, 'sawtooth'); }
  menuOpen() { this.playTone(523, 0.18, 'sine'); }
  keyPress() { this.playTone(1200, 0.05, 'square'); }
}
