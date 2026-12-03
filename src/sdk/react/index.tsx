'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { NeoSDK } from '../index';
import type {
  NeoAssistanceRule,
  NeoCustomEventInput,
  NeoEmotion,
  NeoMode,
  NeoSDKConfig,
  NeoSDKPreferences,
  NeoSDKState,
  NeoTourStepConfig,
} from '../types';

export interface NeoReactContextValue {
  sdk: NeoSDK;
  state: NeoSDKState;
  emit: (event: NeoCustomEventInput) => void;
  configure: (patch: Partial<NeoSDKConfig>) => void;
  registerRule: (rule: NeoAssistanceRule) => void;
  registerTour: (tourId: string, steps: NeoTourStepConfig[]) => void;
  startTour: (tourId?: string, stepIndex?: number) => boolean;
  nextStep: () => void;
  prevStep: () => void;
  quitTour: () => void;
  requestHelp: (context?: string, targetSelector?: string) => void;
  setMode: (mode: NeoMode) => void;
  setEmotion: (emotion: NeoEmotion) => void;
  updatePreferences: (patch: Partial<NeoSDKPreferences>) => void;
  resetPreferences: () => void;
  openSettings: () => void;
  closeSettings: () => void;
}

const NeoReactContext = createContext<NeoReactContextValue | null>(null);

interface NeoUniversalProviderProps {
  children: React.ReactNode;
  config?: NeoSDKConfig;
}

/**
 * Adaptateur React / Next.js du SDK universel NÉO.
 * Monte automatiquement la mascotte isolée en Shadow DOM et expose l'API via useNeoSDK().
 */
export function NeoUniversalProvider({ children, config }: NeoUniversalProviderProps) {
  const sdkRef = useRef<NeoSDK | null>(null);
  if (!sdkRef.current) {
    sdkRef.current = new NeoSDK(config);
  }
  const sdk = sdkRef.current;

  const [state, setState] = useState<NeoSDKState>(() => sdk.getState());

  useEffect(() => {
    const unsub = sdk.subscribe(setState);
    return () => {
      unsub();
    };
  }, [sdk]);

  useEffect(() => {
    if (config) {
      sdk.configure(config);
    }
  }, [sdk, config]);

  useEffect(() => {
    return () => {
      sdkRef.current?.destroy();
      sdkRef.current = null;
    };
  }, []);

  const value = useMemo<NeoReactContextValue>(
    () => ({
      sdk,
      state,
      emit: (event) => sdk.emit(event),
      configure: (patch) => sdk.configure(patch),
      registerRule: (rule) => sdk.registerRule(rule),
      registerTour: (id, steps) => sdk.registerTour(id, steps),
      startTour: (id, idx) => sdk.startTour(id, idx),
      nextStep: () => sdk.nextStep(),
      prevStep: () => sdk.prevStep(),
      quitTour: () => sdk.quitTour(),
      requestHelp: (ctx, sel) => sdk.requestHelp(ctx, sel),
      setMode: (mode) => sdk.setMode(mode),
      setEmotion: (emotion) => sdk.setEmotion(emotion),
      updatePreferences: (patch) => sdk.updatePreferences(patch),
      resetPreferences: () => sdk.resetPreferences(),
      openSettings: () => sdk.openSettings(),
      closeSettings: () => sdk.closeSettings(),
    }),
    [sdk, state],
  );

  return <NeoReactContext.Provider value={value}>{children}</NeoReactContext.Provider>;
}

export function useNeoSDK(): NeoReactContextValue {
  const ctx = useContext(NeoReactContext);
  if (!ctx) {
    throw new Error('useNeoSDK doit être utilisé à l’intérieur de <NeoUniversalProvider>.');
  }
  return ctx;
}
