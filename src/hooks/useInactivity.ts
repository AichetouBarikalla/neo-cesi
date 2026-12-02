import { useEffect, useRef } from 'react';

interface UseInactivityOptions {
  delayMs: number;
  enabled: boolean;
  onIdle: (durationMs: number) => void;
  onActive: () => void;
}

/**
 * Détecte une période d'inactivité utilisateur sans polling agressif.
 */
export function useInactivity({ delayMs, enabled, onIdle, onActive }: UseInactivityOptions) {
  const timerRef = useRef<number | null>(null);
  const idleFiredRef = useRef(false);
  const onIdleRef = useRef(onIdle);
  const onActiveRef = useRef(onActive);

  onIdleRef.current = onIdle;
  onActiveRef.current = onActive;

  useEffect(() => {
    if (!enabled) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const scheduleTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        idleFiredRef.current = true;
        onIdleRef.current(delayMs);
      }, delayMs);
    };

    const handleActivity = () => {
      if (idleFiredRef.current) {
        idleFiredRef.current = false;
        onActiveRef.current();
      }
      scheduleTimer();
    };

    scheduleTimer();

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
    };
  }, [delayMs, enabled]);
}
