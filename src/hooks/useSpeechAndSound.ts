import { useCallback, useEffect, useRef } from 'react';
import type { MascotEmotion } from '../types/neo';

/**
 * Synthèse audio discrète via Web Audio API (sans fichier externe)
 * et lecture vocale facultative via Web Speech API (fr-FR).
 */
export function useSpeechAndSound(soundEnabled: boolean, voiceEnabled: boolean) {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (emotion: MascotEmotion) => {
      if (!soundEnabled || typeof window === 'undefined') return;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const freqMap: Record<MascotEmotion, [number, number]> = {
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

        const [startFreq, endFreq] = freqMap[emotion] ?? [440, 440];
        if (startFreq === 0) return;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.14);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.24);
      } catch {
        // Ignore les blocages d'autoplay navigateur sans erreur console
      }
    },
    [soundEnabled],
  );

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'fr-FR';
        utterance.rate = 1.02;
        utterance.pitch = 1.05;
        utterance.volume = 0.85;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Fallback silencieux si la synthèse vocale échoue
      }
    },
    [voiceEnabled],
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // noop
      }
    }
  }, []);

  useEffect(() => {
    if (!voiceEnabled) {
      stopSpeech();
    }
  }, [voiceEnabled, stopSpeech]);

  return { playTone, speak, stopSpeech };
}
