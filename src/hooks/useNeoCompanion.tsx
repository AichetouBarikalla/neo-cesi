import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PREFERENCES,
  GUIDED_TOUR_STEPS,
  NATIONAL_CHALLENGE_CONFIG,
  STORAGE_ADAPTIVE_KEY,
  STORAGE_PREFS_KEY,
} from '../data/neoConfig';
import { DEFAULT_ADAPTIVE_PROFILE } from '../engine/adaptiveEngine';
import { type ContextEngineState, NeoContextEngine } from '../engine/contextEngine';
import type {
  AdaptiveProfile,
  AppSectionId,
  NationalChallengeConfig,
  NeoEventPayloadMap,
  NeoEventType,
  NeoPreferences,
} from '../types/neo';
import { useInactivity } from './useInactivity';
import { useSpeechAndSound } from './useSpeechAndSound';

function loadPreferences(): NeoPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<NeoPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      colors: {
        ...DEFAULT_PREFERENCES.colors,
        ...(parsed.colors ?? {}),
      },
      dragOffset: {
        ...DEFAULT_PREFERENCES.dragOffset,
        ...(parsed.dragOffset ?? {}),
      },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function loadAdaptive(): AdaptiveProfile {
  if (typeof window === 'undefined') return DEFAULT_ADAPTIVE_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_ADAPTIVE_KEY);
    if (!raw) return DEFAULT_ADAPTIVE_PROFILE;
    return { ...DEFAULT_ADAPTIVE_PROFILE, ...(JSON.parse(raw) as Partial<AdaptiveProfile>) };
  } catch {
    return DEFAULT_ADAPTIVE_PROFILE;
  }
}

export interface NeoContextValue {
  preferences: NeoPreferences;
  engineState: ContextEngineState;
  activeSection: AppSectionId;
  systemPrefersReducedMotion: boolean;
  effectiveReducedMotion: boolean;
  updatePreferences: (patch: Partial<NeoPreferences>) => void;
  resetPreferences: () => void;
  navigateTo: (section: AppSectionId) => void;
  emit: <T extends NeoEventType>(type: T, payload: NeoEventPayloadMap[T]) => void;
  requestHelp: (source?: 'mascot' | 'shortcut' | 'external' | 'button') => void;
  acceptGuidance: () => void;
  dismissGuidance: (refused?: boolean) => void;
  startTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  goToTourStep: (stepIndex: number) => void;
  quitTour: () => void;
  showMascot: () => void;
  speakCurrentGuidance: () => void;
  engine: NeoContextEngine;
}

const NeoContext = createContext<NeoContextValue | null>(null);

interface NeoProviderProps {
  children: React.ReactNode;
  config?: NationalChallengeConfig;
}

export function NeoProvider({ children, config = NATIONAL_CHALLENGE_CONFIG }: NeoProviderProps) {
  const [preferences, setPreferences] = useState<NeoPreferences>(() => loadPreferences());
  const [activeSection, setActiveSection] = useState<AppSectionId>('accueil');
  const [systemPrefersReducedMotion, setSystemPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const engineRef = useRef<NeoContextEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new NeoContextEngine(preferences, loadAdaptive(), config);
  }
  const engine = engineRef.current;

  const [engineState, setEngineState] = useState<ContextEngineState>(() => engine.getState());
  const { playTone, speak, stopSpeech } = useSpeechAndSound(
    preferences.soundEnabled,
    preferences.voiceEnabled,
  );
  const lastGuidanceIdRef = useRef<string | null>(null);

  // Abonnement au moteur contextuel
  useEffect(() => {
    return engine.subscribe((next) => {
      setEngineState(next);
    });
  }, [engine]);

  // Détection système prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveReducedMotion = preferences.reducedMotion || systemPrefersReducedMotion;

  // Application du thème et du mode reduced-motion sur <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (effectiveReducedMotion) {
      root.classList.add('neo-reduced-motion');
    } else {
      root.classList.remove('neo-reduced-motion');
    }
  }, [preferences.theme, effectiveReducedMotion]);

  // Persistance localStorage des préférences
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // noop
    }
    engine.updatePreferences(preferences);
  }, [preferences, engine]);

  // Persistance localStorage du profil adaptatif
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ADAPTIVE_KEY, JSON.stringify(engineState.adaptive));
    } catch {
      // noop
    }
  }, [engineState.adaptive]);

  // Horloge réelle de session (1s)
  useEffect(() => {
    const interval = window.setInterval(() => {
      engine.tickElapsed();
    }, 1000);
    return () => window.clearInterval(interval);
  }, [engine]);

  // Message d'accueil lors de la première visite
  useEffect(() => {
    if (!preferences.hasVisitedBefore) {
      const timer = window.setTimeout(() => {
        engine.triggerFirstVisitWelcome();
        setPreferences((prev) => ({ ...prev, hasVisitedBefore: true }));
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [preferences.hasVisitedBefore, engine]);

  // Retour audio / vocal lors d'une nouvelle indication
  useEffect(() => {
    const g = engineState.guidance;
    if (!g) {
      lastGuidanceIdRef.current = null;
      return;
    }
    if (g.id !== lastGuidanceIdRef.current) {
      lastGuidanceIdRef.current = g.id;
      playTone(engineState.emotion);
      if (preferences.voiceEnabled) {
        speak(`${g.title}. ${g.message}`);
      }
    }
  }, [engineState.guidance, engineState.emotion, playTone, speak, preferences.voiceEnabled]);

  const updatePreferences = useCallback((patch: Partial<NeoPreferences>) => {
    setPreferences((prev) => ({
      ...prev,
      ...patch,
      colors: patch.colors ? { ...prev.colors, ...patch.colors } : prev.colors,
      dragOffset: patch.dragOffset ? { ...prev.dragOffset, ...patch.dragOffset } : prev.dragOffset,
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    stopSpeech();
    const fresh: NeoPreferences = {
      ...DEFAULT_PREFERENCES,
      hasVisitedBefore: true,
    };
    setPreferences(fresh);
    try {
      window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(fresh));
      window.localStorage.removeItem(STORAGE_ADAPTIVE_KEY);
    } catch {
      // noop
    }
    engine.updatePreferences(fresh);
  }, [engine, stopSpeech]);

  const navigateTo = useCallback(
    (section: AppSectionId) => {
      setActiveSection(section);
      engine.dispatch('page:changed', { section });
      const el = document.getElementById(`section-${section}`);
      if (el) {
        el.scrollIntoView({ behavior: effectiveReducedMotion ? 'auto' : 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: effectiveReducedMotion ? 'auto' : 'smooth' });
      }
    },
    [engine, effectiveReducedMotion],
  );

  const emit = useCallback(
    <T extends NeoEventType>(type: T, payload: NeoEventPayloadMap[T]) => {
      engine.dispatch(type, payload);
    },
    [engine],
  );

  const requestHelp = useCallback(
    (source: 'mascot' | 'shortcut' | 'external' | 'button' = 'mascot') => {
      engine.dispatch('help:requested', {
        section: activeSection,
        source,
      });
    },
    [engine, activeSection],
  );

  const scrollToTourTarget = useCallback(
    (section: AppSectionId, targetSelector?: string) => {
      setActiveSection(section);
      engine.dispatch('page:changed', { section });

      const scrollBehavior = effectiveReducedMotion ? 'auto' : 'smooth';
      if (targetSelector === '[data-neo-target="nav-settings-btn"]') {
        // Le bouton Paramètres est dans l'en-tête fixe : pas besoin de scroller hors de la vue
        return;
      }
      const targetEl = targetSelector ? document.querySelector<HTMLElement>(targetSelector) : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
        return;
      }
      const sectionEl = document.getElementById(`section-${section}`);
      if (sectionEl) {
        sectionEl.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
      }
    },
    [engine, effectiveReducedMotion],
  );

  const startTour = useCallback(() => {
    if (preferences.mode === 'desactive') {
      updatePreferences({ mode: 'proactif' });
    }
    const step = GUIDED_TOUR_STEPS[0];
    scrollToTourTarget(step.section, step.targetSelector);
    engine.dispatch('tour:started', { stepIndex: 0 });
  }, [engine, preferences.mode, updatePreferences, scrollToTourTarget]);

  const goToTourStep = useCallback(
    (stepIndex: number) => {
      if (stepIndex < 0) return;
      if (stepIndex >= GUIDED_TOUR_STEPS.length) {
        engine.dispatch('tour:step', {
          stepIndex,
          title: 'Visite terminée',
          message: 'Bonne exploration !',
        });
        return;
      }
      const step = GUIDED_TOUR_STEPS[stepIndex];
      scrollToTourTarget(step.section, step.targetSelector);
      engine.dispatch('tour:step', {
        stepIndex,
        targetSelector: step.targetSelector,
        title: step.title,
        message: step.message,
      });
    },
    [engine, scrollToTourTarget],
  );

  const nextTourStep = useCallback(() => {
    const nextIndex = engine.getState().tourStepIndex + 1;
    goToTourStep(nextIndex);
  }, [engine, goToTourStep]);

  const prevTourStep = useCallback(() => {
    const prevIndex = engine.getState().tourStepIndex - 1;
    if (prevIndex >= 0) {
      goToTourStep(prevIndex);
    }
  }, [engine, goToTourStep]);

  const quitTour = useCallback(() => {
    stopSpeech();
    const g = engine.getState().guidance;
    engine.dispatch('guidance:dismissed', {
      guidanceId: g?.id ?? 'tour',
      reason: 'user-closed',
    });
  }, [engine, stopSpeech]);

  const acceptGuidance = useCallback(() => {
    const g = engine.getState().guidance;
    if (!g) return;

    engine.dispatch('guidance:accepted', {
      guidanceId: g.id,
      kind: g.kind,
    });

    if (g.actionType === 'start-tour') {
      startTour();
      return;
    }

    if (g.actionType === 'next-step') {
      nextTourStep();
      return;
    }

    if (g.actionType === 'navigate-lab' && g.nextSection) {
      navigateTo(g.nextSection);
      engine.dispatch('guidance:dismissed', {
        guidanceId: g.id,
        reason: 'user-closed',
      });
      return;
    }

    if (g.targetSelector) {
      const target = document.querySelector<HTMLElement>(g.targetSelector);
      if (target) {
        target.scrollIntoView({
          behavior: effectiveReducedMotion ? 'auto' : 'smooth',
          block: 'center',
        });
        target.focus?.();
      }
    }

    if (g.actionType === 'acknowledge') {
      engine.dispatch('guidance:dismissed', {
        guidanceId: g.id,
        reason: 'user-closed',
      });
    }
  }, [engine, startTour, nextTourStep, navigateTo, effectiveReducedMotion]);

  const dismissGuidance = useCallback(
    (refused = false) => {
      stopSpeech();
      const g = engine.getState().guidance;
      if (!g) return;
      engine.dispatch('guidance:dismissed', {
        guidanceId: g.id,
        reason: refused ? 'refused' : 'user-closed',
      });
    },
    [engine, stopSpeech],
  );

  const showMascot = useCallback(() => {
    updatePreferences({ mode: 'proactif' });
  }, [updatePreferences]);

  const speakCurrentGuidance = useCallback(() => {
    const g = engine.getState().guidance;
    if (g) {
      speak(`${g.title}. ${g.message}`);
    } else {
      speak(`Bonjour, je suis ${preferences.name}, prêt à vous accompagner.`);
    }
  }, [engine, speak, preferences.name]);

  // Détection d'inactivité
  useInactivity({
    delayMs: preferences.inactivityDelayMs,
    enabled: preferences.mode !== 'desactive' && preferences.mode !== 'silencieux',
    onIdle: (durationMs) => {
      engine.dispatch('user:idle', {
        durationMs,
        section: activeSection,
      });
    },
    onActive: () => {
      engine.dispatch('user:active', { section: activeSection });
    },
  });

  // Raccourci clavier global Alt+N pour demander de l'aide à NÉO
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (preferences.mode === 'desactive') {
          showMascot();
        } else {
          requestHelp('shortcut');
        }
      } else if (e.key === 'Escape' && engine.getState().guidance) {
        dismissGuidance(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preferences.mode, showMascot, requestHelp, dismissGuidance, engine]);

  const value = useMemo<NeoContextValue>(
    () => ({
      preferences,
      engineState,
      activeSection,
      systemPrefersReducedMotion,
      effectiveReducedMotion,
      updatePreferences,
      resetPreferences,
      navigateTo,
      emit,
      requestHelp,
      acceptGuidance,
      dismissGuidance,
      startTour,
      nextTourStep,
      prevTourStep,
      goToTourStep,
      quitTour,
      showMascot,
      speakCurrentGuidance,
      engine,
    }),
    [
      preferences,
      engineState,
      activeSection,
      systemPrefersReducedMotion,
      effectiveReducedMotion,
      updatePreferences,
      resetPreferences,
      navigateTo,
      emit,
      requestHelp,
      acceptGuidance,
      dismissGuidance,
      startTour,
      nextTourStep,
      prevTourStep,
      goToTourStep,
      quitTour,
      showMascot,
      speakCurrentGuidance,
      engine,
    ],
  );

  return <NeoContext.Provider value={value}>{children}</NeoContext.Provider>;
}

export function useNeoCompanion(): NeoContextValue {
  const ctx = useContext(NeoContext);
  if (!ctx) {
    throw new Error('useNeoCompanion doit être utilisé à l’intérieur de <NeoProvider>.');
  }
  return ctx;
}
