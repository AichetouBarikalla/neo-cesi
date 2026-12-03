import { createDefaultAdaptiveSnapshot, sdkAdaptive } from './adaptive';
import { interpolate, resolveMessages } from './i18n';
import type {
  NeoAssistanceRule,
  NeoCustomEventInput,
  NeoEmotion,
  NeoGuidanceItem,
  NeoMessagesDictionary,
  NeoMode,
  NeoRecordedEvent,
  NeoSDKConfig,
  NeoSDKPreferences,
  NeoSDKState,
  NeoTourStepConfig,
} from '../types';

type StateListener = (state: NeoSDKState) => void;

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const DEFAULT_COLORS = {
  primary: '#7C3AED',
  secondary: '#0B1026',
  accent: '#2DD4BF',
};

/**
 * Moteur contextuel universel NÉO.
 * Totalement découplé de React, de toute thématique et de toute page spécifique.
 */
export class UniversalNeoEngine {
  private config: NeoSDKConfig;
  private messages: NeoMessagesDictionary;
  private rules: NeoAssistanceRule[];
  private guidedTours: Record<string, NeoTourStepConfig[]>;
  private state: NeoSDKState;
  private listeners = new Set<StateListener>();
  private errorStreaks: Record<string, number> = {};
  private idleNotifiedPages: Record<string, boolean> = {};
  private lastSpontaneousAt = 0;

  constructor(config: NeoSDKConfig = {}) {
    this.config = config;
    this.messages = resolveMessages(config.lang ?? 'fr', config.messages);
    this.rules = [...(config.rules ?? [])];
    this.guidedTours = { ...(config.guidedTours ?? {}) };

    const prefs = this.loadPreferences(config);
    const adaptive = createDefaultAdaptiveSnapshot(config.interventionFrequency ?? 1);

    this.state = {
      emotion: prefs.mode === 'silencieux' ? 'silence' : 'repos',
      guidance: null,
      preferences: prefs,
      adaptive,
      currentPage: this.detectInitialPage(),
      tourActive: false,
      tourId: null,
      tourStepIndex: 0,
      metrics: {
        assistanceOffered: 0,
        assistanceAccepted: 0,
        assistanceRefused: 0,
        errorsCorrected: 0,
        completedTasks: [],
        eventLog: [],
      },
    };
  }

  private storageKey(): string {
    const ns = (this.config.storageNamespace ?? 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
    return `neo_sdk_prefs_${ns}_v1`;
  }

  private detectInitialPage(): string {
    if (typeof window === 'undefined') return 'accueil';
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    return path || 'accueil';
  }

  private loadPreferences(config: NeoSDKConfig): NeoSDKPreferences {
    const defaults: NeoSDKPreferences = {
      name: config.name ?? 'NÉO',
      mode: config.mode ?? 'proactif',
      style: config.style ?? 'bienveillant',
      size: config.size ?? 'normale',
      position: config.position ?? 'bottom-right',
      theme: config.theme ?? 'dark',
      colors: {
        ...DEFAULT_COLORS,
        ...(config.colors ?? {}),
      },
      soundEnabled: config.soundEnabled ?? false,
      voiceEnabled: config.voiceEnabled ?? false,
      reducedMotion: config.reducedMotion ?? false,
      inactivityDelayMs: config.inactivityDelayMs ?? 12000,
      hasVisitedBefore: false,
    };

    if (typeof window === 'undefined') return defaults;
    try {
      const raw = window.localStorage.getItem(this.storageKey());
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<NeoSDKPreferences>;
      return {
        ...defaults,
        ...parsed,
        colors: {
          ...defaults.colors,
          ...(parsed.colors ?? {}),
        },
      };
    } catch {
      return defaults;
    }
  }

  private savePreferences(prefs: NeoSDKPreferences): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(this.storageKey(), JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }

  public getState(): NeoSDKState {
    return this.state;
  }

  public getConfig(): NeoSDKConfig {
    return this.config;
  }

  public getMessages(): NeoMessagesDictionary {
    return this.messages;
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState(): void {
    this.listeners.forEach((l) => l(this.state));
  }

  public configure(patch: Partial<NeoSDKConfig>): void {
    this.config = {
      ...this.config,
      ...patch,
      colors: patch.colors ? { ...this.config.colors, ...patch.colors } : this.config.colors,
      pages: patch.pages ? { ...this.config.pages, ...patch.pages } : this.config.pages,
      messages: patch.messages
        ? { ...this.config.messages, ...patch.messages }
        : this.config.messages,
    };

    if (patch.lang || patch.messages) {
      this.messages = resolveMessages(this.config.lang ?? 'fr', this.config.messages);
    }
    if (patch.rules) {
      this.rules = [...patch.rules];
    }
    if (patch.guidedTours) {
      this.guidedTours = { ...this.guidedTours, ...patch.guidedTours };
    }

    const prefPatch: Partial<NeoSDKPreferences> = {};
    if (patch.name !== undefined) prefPatch.name = patch.name;
    if (patch.mode !== undefined) prefPatch.mode = patch.mode;
    if (patch.style !== undefined) prefPatch.style = patch.style;
    if (patch.size !== undefined) prefPatch.size = patch.size;
    if (patch.position !== undefined) prefPatch.position = patch.position;
    if (patch.theme !== undefined) prefPatch.theme = patch.theme;
    if (patch.soundEnabled !== undefined) prefPatch.soundEnabled = patch.soundEnabled;
    if (patch.voiceEnabled !== undefined) prefPatch.voiceEnabled = patch.voiceEnabled;
    if (patch.reducedMotion !== undefined) prefPatch.reducedMotion = patch.reducedMotion;
    if (patch.inactivityDelayMs !== undefined) {
      prefPatch.inactivityDelayMs = patch.inactivityDelayMs;
    }
    if (patch.colors) {
      prefPatch.colors = { ...this.state.preferences.colors, ...patch.colors };
    }

    if (Object.keys(prefPatch).length > 0) {
      this.updatePreferences(prefPatch);
    } else {
      this.emitState();
    }
  }

  public registerRule(rule: NeoAssistanceRule): void {
    this.rules = [...this.rules.filter((r) => r.id !== rule.id), rule];
  }

  public registerTour(tourId: string, steps: NeoTourStepConfig[]): void {
    this.guidedTours[tourId] = steps;
  }

  public updatePreferences(patch: Partial<NeoSDKPreferences>): void {
    const prevMode = this.state.preferences.mode;
    const nextPrefs: NeoSDKPreferences = {
      ...this.state.preferences,
      ...patch,
      colors: patch.colors
        ? { ...this.state.preferences.colors, ...patch.colors }
        : this.state.preferences.colors,
    };
    this.savePreferences(nextPrefs);

    let emotion = this.state.emotion;
    let guidance = this.state.guidance;
    let tourActive = this.state.tourActive;

    if (nextPrefs.mode === 'silencieux') {
      emotion = 'silence';
      guidance = null;
      tourActive = false;
    } else if (nextPrefs.mode === 'desactive') {
      guidance = null;
      tourActive = false;
    } else if (prevMode === 'silencieux' || prevMode === 'desactive') {
      emotion = 'repos';
    }

    this.state = {
      ...this.state,
      preferences: nextPrefs,
      emotion,
      guidance,
      tourActive,
    };
    this.emitState();
  }

  public resetPreferences(): void {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(this.storageKey());
      } catch {
        // noop
      }
    }
    const fresh = this.loadPreferences({ ...this.config });
    fresh.hasVisitedBefore = true;
    this.savePreferences(fresh);
    this.state = {
      ...this.state,
      preferences: fresh,
      adaptive: createDefaultAdaptiveSnapshot(this.config.interventionFrequency ?? 1),
      emotion: fresh.mode === 'silencieux' ? 'silence' : 'repos',
      guidance: null,
      tourActive: false,
    };
    this.emitState();
  }

  public setEmotion(emotion: NeoEmotion): void {
    const resolved = this.state.preferences.mode === 'silencieux' ? 'silence' : emotion;
    this.state = { ...this.state, emotion: resolved };
    this.emitState();
  }

  public triggerFirstVisitWelcome(): void {
    if (this.config.welcomeOnFirstVisit === false) return;
    if (this.state.preferences.hasVisitedBefore) return;

    this.updatePreferences({ hasVisitedBefore: true });

    const mode: NeoMode = this.state.preferences.mode;
    if (!sdkAdaptive.canIntervene(mode, this.state.adaptive, 'welcome', 'medium', 0)) {
      return;
    }

    const hasTour = Object.keys(this.guidedTours).length > 0;
    const name = this.state.preferences.name;

    this.offerGuidance(
      {
        id: uid('welcome'),
        kind: 'welcome',
        title: interpolate(this.messages.welcomeTitle, { name }),
        message: interpolate(this.messages.welcomeMessage, { name }),
        severity: 'medium',
        showArrow: false,
        actionLabel: hasTour ? this.messages.welcomeAction : undefined,
        dismissLabel: this.messages.welcomeDismiss,
      },
      'accueil',
      true,
    );
  }

  public startTour(tourId = 'default', stepIndex = 0): boolean {
    const steps =
      this.guidedTours[tourId] ?? Object.values(this.guidedTours)[0] ?? [];
    if (steps.length === 0) return false;

    if (this.state.preferences.mode === 'desactive') {
      this.updatePreferences({ mode: 'proactif' });
    }

    const idx = Math.max(0, Math.min(steps.length - 1, stepIndex));
    const step = steps[idx];
    step.onEnter?.();

    this.recordLog('tour:started', tourId, `Visite guidée « ${tourId} » démarrée`);

    const isFinal = Boolean(step.isFinal || idx === steps.length - 1);
    this.state = {
      ...this.state,
      tourActive: true,
      tourId,
      tourStepIndex: idx,
      emotion: isFinal ? 'reussite' : 'accueil',
      guidance: {
        id: uid('tour'),
        kind: 'tour',
        title: step.title,
        message: step.message,
        targetSelector: step.targetSelector,
        severity: 'high',
        showArrow: Boolean(step.targetSelector),
        actionLabel: isFinal ? this.messages.tourFinish : this.messages.tourNext,
        dismissLabel: this.messages.tourQuit,
        tourMeta: {
          tourId,
          stepIndex: idx,
          totalSteps: steps.length,
        },
      },
    };
    this.emitState();
    return true;
  }

  public goToTourStep(stepIndex: number): void {
    const tourId = this.state.tourId ?? 'default';
    const steps = this.guidedTours[tourId] ?? Object.values(this.guidedTours)[0] ?? [];
    if (stepIndex < 0) return;
    if (stepIndex >= steps.length) {
      this.quitTour(true);
      return;
    }

    const step = steps[stepIndex];
    step.onEnter?.();
    const isFinal = Boolean(step.isFinal || stepIndex === steps.length - 1);

    this.state = {
      ...this.state,
      tourActive: true,
      tourId,
      tourStepIndex: stepIndex,
      emotion: isFinal ? 'reussite' : 'assistance',
      guidance: {
        id: uid('tour'),
        kind: 'tour',
        title: step.title,
        message: step.message,
        targetSelector: step.targetSelector,
        severity: 'high',
        showArrow: Boolean(step.targetSelector),
        actionLabel: isFinal ? this.messages.tourFinish : this.messages.tourNext,
        dismissLabel: this.messages.tourQuit,
        tourMeta: {
          tourId,
          stepIndex,
          totalSteps: steps.length,
        },
      },
    };
    this.emitState();
  }

  public nextTourStep(): void {
    this.goToTourStep(this.state.tourStepIndex + 1);
  }

  public prevTourStep(): void {
    this.goToTourStep(this.state.tourStepIndex - 1);
  }

  public quitTour(completed = false): void {
    this.state = {
      ...this.state,
      tourActive: false,
      tourId: null,
      tourStepIndex: 0,
      guidance: null,
      emotion:
        this.state.preferences.mode === 'silencieux'
          ? 'silence'
          : completed
            ? 'reussite'
            : 'repos',
    };
    this.emitState();
  }

  public requestHelp(context?: string, targetSelector?: string): void {
    if (this.state.preferences.mode === 'desactive') return;

    const nextAdaptive = sdkAdaptive.recordHelpRequest(this.state.adaptive);
    const pageKey = context ?? this.state.currentPage;
    const pageCfg = this.config.pages?.[pageKey];

    this.recordLog('help:requested', pageKey, `Aide demandée (${pageKey})`);
    this.state = { ...this.state, adaptive: nextAdaptive };

    const title = pageCfg ? `${this.messages.helpTitle} • ${pageCfg.title}` : this.messages.helpTitle;
    const message = pageCfg
      ? `${pageCfg.summary}${pageCfg.nextHint ? ` ${pageCfg.nextHint}` : ''}`
      : this.messages.helpFallback;

    this.offerGuidance(
      {
        id: uid('help'),
        kind: 'help',
        title,
        message,
        targetSelector: targetSelector ?? pageCfg?.targetSelector,
        severity: 'high',
        showArrow: Boolean(targetSelector ?? pageCfg?.targetSelector),
        actionLabel: targetSelector ?? pageCfg?.targetSelector ? this.messages.idleAction : undefined,
        dismissLabel: this.messages.closeLabel,
      },
      'assistance',
      false,
    );
  }

  public acceptGuidance(): void {
    const g = this.state.guidance;
    if (!g) return;

    if (g.kind === 'welcome' && Object.keys(this.guidedTours).length > 0) {
      this.startTour();
      return;
    }

    if (g.kind === 'tour') {
      this.nextTourStep();
      return;
    }

    const nextAdaptive = sdkAdaptive.recordAcceptance(this.state.adaptive);
    this.recordLog('guidance:accepted', g.kind, `Assistance acceptée (${g.kind})`);

    this.state = {
      ...this.state,
      adaptive: nextAdaptive,
      emotion: 'assistance',
      metrics: {
        ...this.state.metrics,
        assistanceAccepted: this.state.metrics.assistanceAccepted + 1,
      },
    };
    this.emitState();
  }

  public dismissGuidance(refused = false): void {
    const g = this.state.guidance;
    if (!g) return;

    if (g.kind === 'tour') {
      this.quitTour(false);
      return;
    }

    const nextAdaptive = refused
      ? sdkAdaptive.recordRefusal(this.state.adaptive)
      : this.state.adaptive;

    this.recordLog(
      'guidance:dismissed',
      g.kind,
      refused ? 'Proposition d’aide refusée' : 'Indication fermée',
    );

    this.state = {
      ...this.state,
      adaptive: nextAdaptive,
      guidance: null,
      emotion: this.state.preferences.mode === 'silencieux' ? 'silence' : 'repos',
      metrics: {
        ...this.state.metrics,
        assistanceRefused: this.state.metrics.assistanceRefused + (refused ? 1 : 0),
      },
    };
    this.emitState();
  }

  /**
   * Point d'entrée universel pour tout événement standard ou personnalisé.
   */
  public emit(input: NeoCustomEventInput): void {
    const mode = this.state.preferences.mode;
    const type = input.type;

    if (input.tourSteps && input.tourSteps.length > 0) {
      const tId = input.tourId ?? `custom-tour-${Date.now()}`;
      this.registerTour(tId, input.tourSteps);
      this.startTour(tId, 0);
      return;
    }

    if (type === 'help:requested') {
      this.requestHelp(input.context, input.targetSelector);
      return;
    }

    if (type === 'page:changed') {
      const pageId = input.context ?? 'accueil';
      const pageCfg = this.config.pages?.[pageId];
      this.recordLog(type, pageId, `Navigation vers « ${pageCfg?.title ?? pageId} »`);

      this.state = {
        ...this.state,
        currentPage: pageId,
      };

      if (
        pageCfg &&
        !this.state.tourActive &&
        sdkAdaptive.canIntervene(
          mode,
          this.state.adaptive,
          'navigation',
          input.severity ?? 'low',
          this.lastSpontaneousAt,
        )
      ) {
        this.offerGuidance(
          {
            id: uid('nav'),
            kind: 'navigation',
            title: pageCfg.title,
            message:
              this.state.adaptive.detailLevel === 1 || !pageCfg.nextHint
                ? pageCfg.summary
                : `${pageCfg.summary} ${pageCfg.nextHint}`,
            targetSelector: input.targetSelector ?? pageCfg.targetSelector,
            severity: 'low',
            showArrow: false,
            dismissLabel: this.messages.closeLabel,
          },
          'assistance',
          true,
        );
        return;
      }

      if (mode !== 'silencieux' && !this.state.tourActive) {
        this.state = { ...this.state, emotion: 'repos' };
      }
      this.emitState();
      return;
    }

    if (type === 'user:idle') {
      const pageKey = input.context ?? this.state.currentPage;
      const alreadyNotified = Boolean(this.idleNotifiedPages[pageKey]);
      this.recordLog(type, pageKey, `Inactivité détectée sur « ${pageKey} »`);

      if (alreadyNotified) {
        if (mode !== 'silencieux' && this.state.emotion !== 'sommeil') {
          this.state = { ...this.state, emotion: 'sommeil' };
          this.emitState();
        }
        return;
      }

      if (
        sdkAdaptive.canIntervene(
          mode,
          this.state.adaptive,
          'idle',
          input.severity ?? 'low',
          this.lastSpontaneousAt,
        )
      ) {
        this.idleNotifiedPages[pageKey] = true;
        const pageCfg = this.config.pages?.[pageKey];
        this.offerGuidance(
          {
            id: uid('idle'),
            kind: 'idle',
            title: this.messages.idleTitle,
            message: input.message ?? this.messages.idleMessage,
            detail: input.detail ?? pageCfg?.nextHint,
            targetSelector: input.targetSelector ?? pageCfg?.targetSelector,
            severity: 'low',
            showArrow: Boolean(input.targetSelector ?? pageCfg?.targetSelector),
            actionLabel:
              input.targetSelector ?? pageCfg?.targetSelector
                ? this.messages.idleAction
                : undefined,
            dismissLabel: this.messages.idleDismiss,
          },
          'attente',
          true,
        );
        return;
      }

      if (mode !== 'silencieux') {
        this.state = { ...this.state, emotion: 'sommeil' };
      }
      this.emitState();
      return;
    }

    if (type === 'user:active') {
      if (this.state.emotion === 'sommeil' && mode !== 'silencieux') {
        this.state = { ...this.state, emotion: 'repos' };
        this.emitState();
      }
      return;
    }

    // Erreurs de validation, champs requis ou échecs
    const isErrorEvent =
      type === 'form:error' ||
      type === 'field:required' ||
      type === 'validation:error' ||
      type === 'activity:error' ||
      type.endsWith(':error') ||
      type.endsWith(':incorrect');

    if (isErrorEvent) {
      const streakKey = `${type}:${input.fieldId ?? input.context ?? 'global'}`;
      const attempt = input.attempt ?? (this.errorStreaks[streakKey] ?? 0) + 1;
      this.errorStreaks[streakKey] = attempt;

      const label = input.fieldLabel ?? input.fieldId ?? input.context ?? 'Champ';
      this.recordLog(type, input.context, `Erreur sur « ${label} » (essai ${attempt})`);

      const severity = input.severity ?? (attempt >= 2 ? 'high' : 'medium');
      if (
        !sdkAdaptive.canIntervene(
          mode,
          this.state.adaptive,
          'error',
          severity,
          this.lastSpontaneousAt,
        )
      ) {
        this.emitState();
        return;
      }

      const matchedRule = this.findMatchingRule(input, attempt);
      const hintFromList = this.pickProgressiveHint(
        matchedRule?.hints ?? input.hints,
        attempt,
      );

      let message = hintFromList ?? input.message;
      if (!message) {
        if (type === 'field:required' || input.errorType === 'valueMissing') {
          message = interpolate(this.messages.requiredFieldHint, { field: label });
        } else {
          message = interpolate(this.messages.invalidFieldHint, { field: label });
        }
      }

      const title =
        matchedRule?.title ??
        (attempt >= 2 ? `${label} (indice ${attempt})` : label);

      this.offerGuidance(
        {
          id: uid('err'),
          kind: attempt >= 2 ? 'hint' : 'error',
          title,
          message,
          detail: input.detail ?? matchedRule?.detail,
          targetSelector: input.targetSelector ?? matchedRule?.targetSelector,
          severity,
          showArrow: Boolean(input.targetSelector ?? matchedRule?.targetSelector),
          dismissLabel: this.messages.closeLabel,
        },
        matchedRule?.emotion ?? (attempt >= 2 ? 'reflexion' : 'erreur'),
        true,
      );
      return;
    }

    // Réussites (formulaire ou activité)
    const isSuccessEvent =
      type === 'form:success' ||
      type === 'task:completed' ||
      type === 'activity:success' ||
      type.endsWith(':success') ||
      type.endsWith(':completed') ||
      type.endsWith(':correct');

    if (isSuccessEvent) {
      const hadError = Object.keys(this.errorStreaks).length > 0;
      if (input.fieldId) {
        Object.keys(this.errorStreaks).forEach((k) => {
          if (k.endsWith(`:${input.fieldId}`)) delete this.errorStreaks[k];
        });
      } else {
        this.errorStreaks = {};
      }

      const taskId = input.context ?? input.fieldId;
      const completedTasks =
        taskId && !this.state.metrics.completedTasks.includes(taskId)
          ? [...this.state.metrics.completedTasks, taskId]
          : this.state.metrics.completedTasks;

      this.recordLog(type, input.context, input.message ?? `Réussite : ${taskId ?? type}`);
      this.state = {
        ...this.state,
        metrics: {
          ...this.state.metrics,
          errorsCorrected: this.state.metrics.errorsCorrected + (hadError ? 1 : 0),
          completedTasks,
        },
      };

      const matchedRule = this.findMatchingRule(input, 1);
      if (
        sdkAdaptive.canIntervene(
          mode,
          this.state.adaptive,
          'success',
          input.severity ?? 'medium',
          this.lastSpontaneousAt,
        )
      ) {
        this.offerGuidance(
          {
            id: uid('ok'),
            kind: 'success',
            title: matchedRule?.title ?? this.messages.successTitle,
            message:
              input.message ?? matchedRule?.successMessage ?? this.messages.successMessage,
            detail: input.detail,
            targetSelector: input.targetSelector,
            severity: 'medium',
            showArrow: false,
            dismissLabel: this.messages.closeLabel,
          },
          'reussite',
          true,
        );
        return;
      }

      this.emitState();
      return;
    }

    // Événement personnalisé générique extensible via règles ou payload direct
    const streakKey = `custom:${type}:${input.context ?? input.fieldId ?? 'default'}`;
    const attempt = input.attempt ?? (this.errorStreaks[streakKey] ?? 0) + 1;
    this.errorStreaks[streakKey] = attempt;

    const matchedRule = this.findMatchingRule(input, attempt);
    const progressiveHint = this.pickProgressiveHint(
      matchedRule?.hints ?? input.hints,
      attempt,
    );
    const resolvedMessage = progressiveHint ?? input.message;

    this.recordLog(type, input.context, resolvedMessage ?? `Événement personnalisé : ${type}`);

    if (!resolvedMessage) {
      this.emitState();
      return;
    }

    const severity = input.severity ?? matchedRule?.severity ?? 'medium';
    const isExplicitHostRule = Boolean(matchedRule);
    if (
      !sdkAdaptive.canIntervene(
        mode,
        this.state.adaptive,
        'custom',
        isExplicitHostRule && severity === 'medium' ? 'high' : severity,
        this.lastSpontaneousAt,
      )
    ) {
      this.emitState();
      return;
    }

    this.offerGuidance(
      {
        id: uid('custom'),
        kind: 'custom',
        title: matchedRule?.title ?? input.fieldLabel ?? this.messages.helpTitle,
        message: resolvedMessage,
        detail: input.detail ?? matchedRule?.detail,
        targetSelector: input.targetSelector ?? matchedRule?.targetSelector,
        severity,
        showArrow: Boolean(input.targetSelector ?? matchedRule?.targetSelector),
        dismissLabel: this.messages.closeLabel,
      },
      matchedRule?.emotion ?? 'assistance',
      true,
    );
  }

  private findMatchingRule(
    input: NeoCustomEventInput,
    attempt: number,
  ): NeoAssistanceRule | undefined {
    return this.rules.find((rule) => {
      const m = rule.match;
      if (m.eventType && m.eventType !== input.type) return false;
      if (m.context && m.context !== input.context) return false;
      if (m.fieldId && m.fieldId !== input.fieldId) return false;
      if (m.errorType && m.errorType !== input.errorType) return false;
      if (m.minAttempt !== undefined && attempt < m.minAttempt) return false;
      return true;
    });
  }

  private pickProgressiveHint(hints: string[] | undefined, attempt: number): string | undefined {
    if (!hints || hints.length === 0) return undefined;
    const index = Math.min(hints.length - 1, Math.max(0, attempt - 1));
    return hints[index];
  }

  private offerGuidance(
    guidance: NeoGuidanceItem,
    emotion: NeoEmotion,
    isSpontaneous: boolean,
  ): void {
    const mode = this.state.preferences.mode;
    if (mode === 'desactive' || mode === 'silencieux') return;

    this.lastSpontaneousAt = isSpontaneous ? Date.now() : this.lastSpontaneousAt;
    this.state = {
      ...this.state,
      emotion,
      guidance,
      metrics: {
        ...this.state.metrics,
        assistanceOffered: this.state.metrics.assistanceOffered + 1,
      },
    };
    this.emitState();
  }

  private recordLog(type: string, context: string | undefined, summary: string): void {
    const entry: NeoRecordedEvent = {
      id: uid('log'),
      type,
      context,
      summary,
      timestamp: Date.now(),
    };
    this.config.onEvent?.(entry);
    this.state = {
      ...this.state,
      metrics: {
        ...this.state.metrics,
        eventLog: [entry, ...this.state.metrics.eventLog].slice(0, 30),
      },
    };
  }
}
