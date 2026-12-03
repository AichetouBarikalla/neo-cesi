/**
 * Contrats TypeScript universels du SDK NÉO.
 * Indépendants de toute application ou framework hôte.
 */

export type NeoEmotion =
  | 'accueil'
  | 'repos'
  | 'reflexion'
  | 'assistance'
  | 'erreur'
  | 'reussite'
  | 'attente'
  | 'sommeil'
  | 'silence';

export type NeoMode = 'proactif' | 'discret' | 'manuel' | 'silencieux' | 'desactive';
export type NeoStyle = 'bienveillant' | 'concis' | 'technique' | 'ludique';
export type NeoSize = 'petite' | 'normale' | 'grande';
export type NeoPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
export type NeoTheme = 'dark' | 'light';
export type NeoSeverity = 'info' | 'low' | 'medium' | 'high';
export type NeoLanguage = 'fr' | 'en' | string;

export interface NeoColors {
  primary: string;
  secondary: string;
  accent: string;
}

export interface NeoTourStepConfig {
  id: string;
  label?: string;
  title: string;
  message: string;
  targetSelector?: string;
  pageId?: string;
  isFinal?: boolean;
  onEnter?: () => void;
}

export interface NeoRuleMatch {
  eventType?: string;
  context?: string;
  fieldId?: string;
  errorType?: string;
  minAttempt?: number;
}

export interface NeoAssistanceRule {
  id: string;
  match: NeoRuleMatch;
  title?: string;
  /** Liste d'indices progressifs du plus vague au plus précis (sans spoiler direct de quiz). */
  hints: string[];
  detail?: string;
  severity?: NeoSeverity;
  emotion?: NeoEmotion;
  targetSelector?: string;
  /** Si défini, indique l'émotion de réussite associée lorsque l'activité aboutit. */
  successMessage?: string;
}

export interface NeoCustomEventInput {
  type: string;
  context?: string;
  targetSelector?: string;
  fieldId?: string;
  fieldLabel?: string;
  errorType?: string;
  severity?: NeoSeverity;
  message?: string;
  detail?: string;
  hints?: string[];
  attempt?: number;
  successCondition?: string;
  tourId?: string;
  tourSteps?: NeoTourStepConfig[];
  metadata?: Record<string, string | number | boolean>;
}

export interface NeoPageMessageConfig {
  title: string;
  summary: string;
  nextHint?: string;
  targetSelector?: string;
}

export interface NeoMessagesDictionary {
  welcomeTitle: string;
  welcomeMessage: string;
  welcomeAction: string;
  welcomeDismiss: string;
  idleTitle: string;
  idleMessage: string;
  idleAction: string;
  idleDismiss: string;
  helpTitle: string;
  helpFallback: string;
  requiredFieldHint: string;
  invalidFieldHint: string;
  successTitle: string;
  successMessage: string;
  tourNext: string;
  tourPrev: string;
  tourQuit: string;
  tourRestart: string;
  tourFinish: string;
  tourProgressLabel: string;
  settingsTitle: string;
  closeLabel: string;
  reShowLabel: string;
}

export interface NeoSDKConfig {
  /** Nom affiché de l'assistant (défaut : 'NÉO'). */
  name?: string;
  /** Langue principale ('fr' par défaut, 'en' intégré ou dictionnaire personnalisé). */
  lang?: NeoLanguage;
  /** Thématique ou titre applicatif fourni par l'hôte (aucune thématique imposée). */
  topic?: string;
  /** Identifiant de stockage localStorage pour isoler les préférences par application. */
  storageNamespace?: string;
  theme?: NeoTheme;
  mode?: NeoMode;
  style?: NeoStyle;
  size?: NeoSize;
  position?: NeoPosition;
  colors?: Partial<NeoColors>;
  voiceEnabled?: boolean;
  soundEnabled?: boolean;
  reducedMotion?: boolean;
  /** Délai d'inactivité avant suggestion discrète (ms). */
  inactivityDelayMs?: number;
  /** Fréquence de base d'intervention (0.25 à 1.5, défaut : 1). */
  interventionFrequency?: number;
  /** Active la détection automatique sûre sur le DOM hôte. */
  autoObserveDom?: boolean;
  /** Active l'accueil lors de la première visite. */
  welcomeOnFirstVisit?: boolean;
  /** Désactive l'élément personnalisé ou limite à une zone CSS précise. */
  rootSelector?: string;
  /** Messages personnalisés par section/page. */
  pages?: Record<string, NeoPageMessageConfig>;
  /** Règles d'assistance extensibles sans modifier le moteur. */
  rules?: NeoAssistanceRule[];
  /** Parcours guidés nommés (ou 'default'). */
  guidedTours?: Record<string, NeoTourStepConfig[]>;
  /** Surcharge partielle des textes d'interface. */
  messages?: Partial<NeoMessagesDictionary>;
  /** Sélecteurs ou noms de champs supplémentaires à traiter comme sensibles (jamais lus/loggés). */
  sensitiveFieldSelectors?: string[];
  /** Callback optionnel déclenché à chaque changement d'état du SDK. */
  onEvent?: (event: NeoRecordedEvent) => void;
}

export interface NeoGuidanceItem {
  id: string;
  kind: 'welcome' | 'idle' | 'error' | 'hint' | 'success' | 'navigation' | 'help' | 'tour' | 'custom';
  title: string;
  message: string;
  detail?: string;
  targetSelector?: string;
  severity: NeoSeverity;
  showArrow: boolean;
  actionLabel?: string;
  dismissLabel?: string;
  tourMeta?: {
    tourId: string;
    stepIndex: number;
    totalSteps: number;
  };
}

export interface NeoAdaptiveSnapshot {
  frequencyMultiplier: number;
  detailLevel: 1 | 2 | 3;
  consecutiveRefusals: number;
  totalRefusals: number;
  totalHelpRequests: number;
  totalAccepted: number;
  spontaneousCooldownMs: number;
  statusLabel: string;
}

export interface NeoRecordedEvent {
  id: string;
  type: string;
  context?: string;
  summary: string;
  timestamp: number;
}

export interface NeoSDKPreferences {
  name: string;
  mode: NeoMode;
  style: NeoStyle;
  size: NeoSize;
  position: NeoPosition;
  theme: NeoTheme;
  colors: NeoColors;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  reducedMotion: boolean;
  inactivityDelayMs: number;
  hasVisitedBefore: boolean;
}

export interface NeoSDKState {
  emotion: NeoEmotion;
  guidance: NeoGuidanceItem | null;
  preferences: NeoSDKPreferences;
  adaptive: NeoAdaptiveSnapshot;
  currentPage: string;
  tourActive: boolean;
  tourId: string | null;
  tourStepIndex: number;
  metrics: {
    assistanceOffered: number;
    assistanceAccepted: number;
    assistanceRefused: number;
    errorsCorrected: number;
    completedTasks: string[];
    eventLog: NeoRecordedEvent[];
  };
}
