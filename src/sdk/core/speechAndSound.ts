import type { NeoEmotion } from '../types';

export class NeoSpeechAndSound {
  private audioCtx: AudioContext | null = null;

  public playTone(emotion: NeoEmotion, enabled: boolean): void {
    if (!enabled || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      const map: Record<NeoEmotion, [number, number]> = {
        accueil: [523.25, 659.25],
        repos: [440, 440],
        reflexion: [392, 440],
        assistance: [587.33, 783.99],
        erreur: [349.23, 293.66],
        reussite: [523.25, 783.99],
        attente: [440, 493.88],
        sommeil: [293.66, 261.63],
        silence: [0, 0],
      };
      const [start, end] = map[emotion] ?? [440, 440];
      if (start === 0) return;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(start, now);
      osc.frequency.exponentialRampToValueAtTime(end, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // noop
    }
  }

  public speak(text: string, enabled: boolean, lang = 'fr'): void {
    if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang.toLowerCase().startsWith('en') ? 'en-US' : 'fr-FR';
      u.rate = 1.02;
      u.pitch = 1.05;
      u.volume = 0.85;
      window.speechSynthesis.speak(u);
    } catch {
      // noop
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // noop
      }
    }
  }
}
