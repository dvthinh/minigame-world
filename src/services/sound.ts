/**
 * Lightweight Web Audio API sound synthesizer.
 * Zero external audio files required; never autoplays before user gesture.
 */
class SoundService {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.7;

  configure(enabled: boolean, volume = 0.7): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.2,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    const peak = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playShoot(): void {
    this.tone(240, 560, 0.09, 'triangle', 0.18);
    this.tone(520, 760, 0.06, 'sine', 0.1, 0.02);
  }

  playBounce(): void {
    this.tone(420, 310, 0.055, 'sine', 0.12);
  }

  playPop(combo = 1): void {
    const base = 420 + Math.min(combo, 8) * 55;
    this.tone(base, base * 1.48, 0.085, 'sine', 0.22);
    this.tone(base * 1.5, base * 1.9, 0.07, 'triangle', 0.12, 0.035);
  }

  playDrop(count = 1): void {
    const steps = Math.min(4, Math.max(1, count));
    for (let i = 0; i < steps; i += 1) {
      const f = 520 + i * 110;
      this.tone(f, f * 1.25, 0.09, 'sine', 0.14, i * 0.045);
    }
  }

  playRowAdd(): void {
    this.tone(160, 95, 0.16, 'sawtooth', 0.12);
  }

  playPickup(): void {
    this.tone(360, 460, 0.05, 'sine', 0.11);
  }

  playPlace(): void {
    this.tone(220, 150, 0.065, 'triangle', 0.22);
    this.tone(440, 510, 0.05, 'sine', 0.1, 0.015);
  }

  playInvalid(): void {
    this.tone(190, 130, 0.09, 'square', 0.08);
  }

  playClear(linesCleared = 1, streak = 1): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const count = Math.min(notes.length, 2 + linesCleared);
    const pitchBoost = 1 + Math.min(streak - 1, 5) * 0.06;
    for (let i = 0; i < count; i += 1) {
      const freq = notes[i] * pitchBoost;
      this.tone(freq, freq * 1.04, 0.16, 'triangle', 0.19, i * 0.055);
    }
  }

  playGameOver(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.tone(n, n * 0.94, 0.22, 'triangle', 0.18, idx * 0.12);
    });
  }

  playButton(): void {
    this.tone(540, 660, 0.04, 'sine', 0.08);
  }
}

export const soundService = new SoundService();
export default soundService;
