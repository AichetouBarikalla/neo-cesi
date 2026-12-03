import { NeoDomObserver } from './core/domObserver';
import { UniversalNeoEngine } from './core/universalEngine';
import type {
  NeoAssistanceRule,
  NeoCustomEventInput,
  NeoEmotion,
  NeoMode,
  NeoSDKConfig,
  NeoSDKPreferences,
  NeoSDKState,
  NeoTourStepConfig,
} from './types';
import { NeoShadowWidget } from './ui/shadowWidget';
import { registerNeoWebComponent } from './ui/webComponent';

export * from './types';
export { UniversalNeoEngine } from './core/universalEngine';
export { NeoDomObserver } from './core/domObserver';
export { NeoShadowWidget } from './ui/shadowWidget';
export { NeoCompanionElement, registerNeoWebComponent } from './ui/webComponent';

/**
 * Instance autonome du SDK universel NÉO.
 * Peut être initialisée dans n'importe quelle application web (HTML/JS, React, Vue, Angular, Next.js).
 */
export class NeoSDK {
  public readonly engine: UniversalNeoEngine;
  private observer: NeoDomObserver | null = null;
  private widget: NeoShadowWidget | null = null;
  private destroyed = false;

  constructor(config: NeoSDKConfig = {}, options?: { mountWidget?: boolean }) {
    this.engine = new UniversalNeoEngine(config);

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      if (options?.mountWidget !== false) {
        this.widget = new NeoShadowWidget(this.engine);
      }
      if (config.autoObserveDom !== false) {
        this.observer = new NeoDomObserver(this.engine, {
          rootSelector: config.rootSelector,
          sensitiveFieldSelectors: config.sensitiveFieldSelectors,
        });
        this.observer.start();
      }
      this.engine.triggerFirstVisitWelcome();
    }
  }

  public configure(patch: Partial<NeoSDKConfig>): void {
    this.engine.configure(patch);
  }

  public emit(event: NeoCustomEventInput): void {
    if (this.destroyed) return;
    this.engine.emit(event);
  }

  public registerRule(rule: NeoAssistanceRule): void {
    this.engine.registerRule(rule);
  }

  public registerTour(tourId: string, steps: NeoTourStepConfig[]): void {
    this.engine.registerTour(tourId, steps);
  }

  public startTour(tourId = 'default', stepIndex = 0): boolean {
    return this.engine.startTour(tourId, stepIndex);
  }

  public nextStep(): void {
    this.engine.nextTourStep();
  }

  public prevStep(): void {
    this.engine.prevTourStep();
  }

  public quitTour(): void {
    this.engine.quitTour(false);
  }

  public requestHelp(context?: string, targetSelector?: string): void {
    this.engine.requestHelp(context, targetSelector);
  }

  public setMode(mode: NeoMode): void {
    this.engine.updatePreferences({ mode });
  }

  public setEmotion(emotion: NeoEmotion): void {
    this.engine.setEmotion(emotion);
  }

  public updatePreferences(patch: Partial<NeoSDKPreferences>): void {
    this.engine.updatePreferences(patch);
  }

  public resetPreferences(): void {
    this.engine.resetPreferences();
  }

  public openSettings(): void {
    this.widget?.openSettings();
  }

  public closeSettings(): void {
    this.widget?.closeSettings();
  }

  public getState(): NeoSDKState {
    return this.engine.getState();
  }

  public subscribe(listener: (state: NeoSDKState) => void): () => void {
    return this.engine.subscribe(listener);
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.observer?.destroy();
    this.observer = null;
    this.widget?.destroy();
    this.widget = null;
  }
}

let activeSingleton: NeoSDK | null = null;

export function createNeo(config: NeoSDKConfig = {}): NeoSDK {
  return new NeoSDK(config);
}

/**
 * Initialise ou réinitialise proprement l'instance globale NÉO.
 */
export function initNeo(config: NeoSDKConfig = {}): NeoSDK {
  if (activeSingleton) {
    activeSingleton.destroy();
  }
  activeSingleton = new NeoSDK(config);
  return activeSingleton;
}

export function getNeoInstance(): NeoSDK | null {
  return activeSingleton;
}

export function destroyNeo(): void {
  activeSingleton?.destroy();
  activeSingleton = null;
}

export const NeoCompanion = {
  create: createNeo,
  init: initNeo,
  getInstance: getNeoInstance,
  destroy: destroyNeo,
  registerWebComponent: registerNeoWebComponent,
  emit: (event: NeoCustomEventInput) => activeSingleton?.emit(event),
  configure: (patch: Partial<NeoSDKConfig>) => activeSingleton?.configure(patch),
  registerRule: (rule: NeoAssistanceRule) => activeSingleton?.registerRule(rule),
  registerTour: (tourId: string, steps: NeoTourStepConfig[]) =>
    activeSingleton?.registerTour(tourId, steps),
  startTour: (tourId = 'default', stepIndex = 0) =>
    activeSingleton?.startTour(tourId, stepIndex) ?? false,
  nextStep: () => activeSingleton?.nextStep(),
  prevStep: () => activeSingleton?.prevStep(),
  quitTour: () => activeSingleton?.quitTour(),
  requestHelp: (context?: string, targetSelector?: string) =>
    activeSingleton?.requestHelp(context, targetSelector),
  setMode: (mode: NeoMode) => activeSingleton?.setMode(mode),
  setEmotion: (emotion: NeoEmotion) => activeSingleton?.setEmotion(emotion),
  openSettings: () => activeSingleton?.openSettings(),
  closeSettings: () => activeSingleton?.closeSettings(),
  getState: () => activeSingleton?.getState() ?? null,
};

if (typeof window !== 'undefined') {
  registerNeoWebComponent();
  (window as unknown as { NeoCompanion?: typeof NeoCompanion }).NeoCompanion = NeoCompanion;
}

export default NeoCompanion;
