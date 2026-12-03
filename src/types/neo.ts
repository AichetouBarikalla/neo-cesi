/**
 * Types fondamentaux pour le compagnon d'interface NÉO,
 * son moteur contextuel et son moteur adaptatif.
 */

export type MascotEmotion =
  | 'accueil'
  | 'repos'
  | 'reflexion'
  | 'assistance'
  | 'erreur'
  | 'reussite'
  | 'attente'
  | 'sommeil'
  | 'silence';

export type InterventionMode =
  | 'proactif'
  | 'discret'
  | 'manuel'
  | 'silencieux'
  | 'desactive';

export type AssistanceStyle = 'bienveillant' | 'concis' | 'technique' | 'ludique';

export type MascotSize = 'petite' | 'normale' | 'grande';

export type MascotPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left';

export type AppSectionId =
  | 'accueil'
  | 'laboratoire'
  | 'personnalisation'
  | 'tableau-de-bord'
  | 'a-propos';

export type ThemeMode = 'dark' | 'light';

export interface MascotColors {
  primary: string;
  secondary: string;
  accent: string;
  presetId: string;
}

export interface NeoPreferences {
  name: string;
  mode: InterventionMode;
  style: AssistanceStyle;
  size: MascotSize;
  position: MascotPosition;
  dragOffset: { x: number; y: number };
  colors: MascotColors;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  reducedMotion: boolean;
  theme: ThemeMode;
  inactivityDelayMs: number;
  hasVisitedBefore: boolean;
}

/**
 * Événements normalisés reçus par le moteur contextuel.
 * Conçus pour permettre l'intégration directe dans l'application du défi national.
 */
export type NeoEventType =
  | 'page:changed'
  | 'user:idle'
  | 'user:active'
  | 'form:error'
  | 'form:success'
  | 'quiz:incorrect'
  | 'quiz:correct'
  | 'task:completed'
  | 'help:requested'
  | 'guidance:accepted'
  | 'guidance:dismissed'
  | 'tour:started'
  | 'tour:step';

export interface NeoEventPayloadMap {
  'page:changed': {
    section: AppSectionId | string;
    label?: string;
  };
  'user:idle': {
    durationMs: number;
    section: AppSectionId | string;
    targetId?: string;
  };
  'user:active': {
    section?: AppSectionId | string;
  };
  'form:error': {
    fieldId: string;
    fieldLabel: string;
    errorType: string;
    message?: string;
    targetSelector?: string;
  };
  'form:success': {
    formId: string;
    correctedAfterHelp?: boolean;
    message?: string;
  };
  'quiz:incorrect': {
    questionId: string;
    attempt: number;
    hint?: string;
    targetSelector?: string;
  };
  'quiz:correct': {
    questionId: string;
    correctedAfterHelp?: boolean;
  };
  'task:completed': {
    taskId: string;
    title: string;
    totalTasks?: number;
  };
  'help:requested': {
    section: AppSectionId | string;
    source: 'mascot' | 'shortcut' | 'external' | 'button';
    contextId?: string;
  };
  'guidance:accepted': {
    guidanceId: string;
    kind: GuidanceKind;
  };
  'guidance:dismissed': {
    guidanceId: string;
    reason: 'user-closed' | 'refused' | 'auto-replaced';
  };
  'tour:started': {
    stepIndex: number;
  };
  'tour:step': {
    stepIndex: number;
    targetSelector?: string;
    title: string;
    message: string;
  };
}

export interface NeoEvent<T extends NeoEventType = NeoEventType> {
  id: string;
  type: T;
  timestamp: number;
  payload: NeoEventPayloadMap[T];
}

export type GuidanceKind =
  | 'welcome'
  | 'idle'
  | 'error'
  | 'hint'
  | 'success'
  | 'navigation'
  | 'progression'
  | 'help'
  | 'tour';

export interface NeoGuidance {
  id: string;
  kind: GuidanceKind;
  title: string;
  message: string;
  detail?: string;
  targetSelector?: string;
  actionLabel?: string;
  dismissLabel?: string;
  showArrow?: boolean;
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
  actionType?: 'start-tour' | 'focus-target' | 'next-step' | 'navigate-lab' | 'acknowledge';
  nextSection?: AppSectionId;
  tourMeta?: {
    stepIndex: number;
    totalSteps: number;
  };
}

export interface AdaptiveProfile {
  /** Score entre 0.25 (très discret) et 1.5 (très aidant) */
  frequencyMultiplier: number;
  /** Niveau de détail (1 = concis, 2 = standard, 3 = détaillé) */
  detailLevel: 1 | 2 | 3;
  consecutiveRefusals: number;
  totalRefusals: number;
  totalHelpRequests: number;
  totalAccepted: number;
  /** Cooldown adaptatif minimum entre interventions spontanées (ms) */
  spontaneousCooldownMs: number;
  statusLabel: string;
}

export interface SessionMetrics {
  sessionStartedAt: number;
  elapsedSeconds: number;
  assistanceOffered: number;
  assistanceAccepted: number;
  assistanceRefused: number;
  errorsCorrectedAfterHelp: number;
  completedActivities: string[];
  totalActivitiesCount: number;
  visitedSections: string[];
  progressPercent: number;
  eventLog: Array<{
    id: string;
    type: NeoEventType;
    summary: string;
    timestamp: number;
  }>;
}

export interface NationalChallengeConfig {
  appName: string;
  challengeSubtitle: string;
  defaultMascotName: string;
  sectionDescriptions: Record<string, { title: string; summary: string; nextHint: string; targetSelector?: string }>;
  customScenarios?: Record<string, string>;
}
