import {
  formatByStyle,
  GUIDED_TOUR_STEPS,
  NATIONAL_CHALLENGE_CONFIG,
  QUIZ_QUESTIONS,
} from '../data/neoConfig';
import type {
  AdaptiveProfile,
  AssistanceStyle,
  MascotEmotion,
  NationalChallengeConfig,
  NeoEvent,
  NeoEventPayloadMap,
  NeoEventType,
  NeoGuidance,
  NeoPreferences,
  SessionMetrics,
} from '../types/neo';
import { adaptiveEngine, DEFAULT_ADAPTIVE_PROFILE } from './adaptiveEngine';

export interface ContextEngineState {
  emotion: MascotEmotion;
  guidance: NeoGuidance | null;
  adaptive: AdaptiveProfile;
  metrics: SessionMetrics;
  currentSection: string;
  errorStreaks: Record<string, number>;
  idleNotifiedForSection: Record<string, boolean>;
  lastSpontaneousAt: number;
  tourActive: boolean;
  tourStepIndex: number;
}

type Listener = (state: ContextEngineState) => void;

const TOTAL_LAB_ACTIVITIES = 3; // Formulaire intelligent, Mini-quiz réactif, Visite guidée

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createInitialMetrics(): SessionMetrics {
  return {
    sessionStartedAt: Date.now(),
    elapsedSeconds: 0,
    assistanceOffered: 0,
    assistanceAccepted: 0,
    assistanceRefused: 0,
    errorsCorrectedAfterHelp: 0,
    completedActivities: [],
    totalActivitiesCount: TOTAL_LAB_ACTIVITIES,
    visitedSections: ['accueil'],
    progressPercent: 0,
    eventLog: [],
  };
}

/**
 * Moteur contextuel autonome et découplé des composants de démonstration.
 * Peut être réutilisé directement dans l'application du défi national.
 */
export class NeoContextEngine {
  private state: ContextEngineState;
  private preferences: NeoPreferences;
  private config: NationalChallengeConfig;
  private listeners: Set<Listener> = new Set();

  constructor(
    preferences: NeoPreferences,
    initialAdaptive: AdaptiveProfile = DEFAULT_ADAPTIVE_PROFILE,
    config: NationalChallengeConfig = NATIONAL_CHALLENGE_CONFIG,
  ) {
    this.preferences = preferences;
    this.config = config;
    this.state = {
      emotion: preferences.mode === 'silencieux' ? 'silence' : 'repos',
      guidance: null,
      adaptive: initialAdaptive,
      metrics: createInitialMetrics(),
      currentSection: 'accueil',
      errorStreaks: {},
      idleNotifiedForSection: {},
      lastSpontaneousAt: 0,
      tourActive: false,
      tourStepIndex: 0,
    };
  }

  public getState(): ContextEngineState {
    return this.state;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState(): void {
    this.listeners.forEach((listener) => listener(this.state));
  }

  public updatePreferences(next: NeoPreferences): void {
    const prevMode = this.preferences.mode;
    this.preferences = next;

    if (next.mode === 'silencieux') {
      this.state = {
        ...this.state,
        emotion: 'silence',
        guidance: null,
        tourActive: false,
      };
      this.emitState();
      return;
    }

    if (next.mode === 'desactive') {
      this.state = {
        ...this.state,
        guidance: null,
        tourActive: false,
      };
      this.emitState();
      return;
    }

    if (prevMode === 'silencieux' || prevMode === 'desactive') {
      this.state = {
        ...this.state,
        emotion: 'repos',
      };
      this.emitState();
    }
  }

  public updateConfig(config: NationalChallengeConfig): void {
    this.config = config;
  }

  public setEmotion(emotion: MascotEmotion): void {
    if (this.preferences.mode === 'silencieux') {
      emotion = 'silence';
    }
    this.state = { ...this.state, emotion };
    this.emitState();
  }

  public tickElapsed(): void {
    const elapsedSeconds = Math.max(
      0,
      Math.floor((Date.now() - this.state.metrics.sessionStartedAt) / 1000),
    );
    if (elapsedSeconds !== this.state.metrics.elapsedSeconds) {
      this.state = {
        ...this.state,
        metrics: {
          ...this.state.metrics,
          elapsedSeconds,
        },
      };
      this.emitState();
    }
  }

  public triggerFirstVisitWelcome(): void {
    if (
      this.preferences.mode === 'desactive' ||
      this.preferences.mode === 'silencieux' ||
      this.preferences.mode === 'manuel'
    ) {
      return;
    }

    const name = this.preferences.name || this.config.defaultMascotName;
    const style = this.preferences.style;

    const message = formatByStyle(style, {
      bienveillant: `Bonjour ! Je suis ${name}, votre compagnon numérique. Souhaitez-vous découvrir cet espace avec moi ?`,
      concis: `Bonjour, je suis ${name}. Lancer la visite guidée ?`,
      technique: `Initialisation de ${name} terminée. Souhaitez-vous parcourir l'architecture et le laboratoire interactif ?`,
      ludique: `Coucou ! Moi c'est ${name} ! On explore cet espace futuriste ensemble ?`,
    });

    this.offerGuidance(
      {
        id: createId('guide'),
        kind: 'welcome',
        title: `Bienvenue avec ${name}`,
        message,
        targetSelector: '[data-neo-target="hero-discover-btn"]',
        actionLabel: 'Découvrir ensemble',
        dismissLabel: 'Plus tard',
        showArrow: true,
        priority: 'medium',
        createdAt: Date.now(),
        actionType: 'start-tour',
      },
      'accueil',
      true,
    );
  }

  private appendLog(type: NeoEventType, summary: string): SessionMetrics['eventLog'] {
    const nextEntry = {
      id: createId('evt'),
      type,
      summary,
      timestamp: Date.now(),
    };
    return [nextEntry, ...this.state.metrics.eventLog].slice(0, 25);
  }

  private computeProgress(completedActivities: string[], visitedSections: string[]): number {
    if (completedActivities.length >= TOTAL_LAB_ACTIVITIES) {
      return 100;
    }
    const activityWeight = (completedActivities.length / TOTAL_LAB_ACTIVITIES) * 80;
    const sectionWeight = (Math.min(visitedSections.length, 5) / 5) * 20;
    return Math.min(99, Math.round(activityWeight + sectionWeight));
  }

  private offerGuidance(
    guidance: NeoGuidance,
    emotion: MascotEmotion,
    isSpontaneous: boolean,
  ): void {
    if (this.preferences.mode === 'desactive' || this.preferences.mode === 'silencieux') {
      return;
    }

    this.state = {
      ...this.state,
      emotion,
      guidance,
      lastSpontaneousAt: isSpontaneous ? Date.now() : this.state.lastSpontaneousAt,
      metrics: {
        ...this.state.metrics,
        assistanceOffered: this.state.metrics.assistanceOffered + 1,
      },
    };
    this.emitState();
  }

  public dispatch<T extends NeoEventType>(type: T, payload: NeoEventPayloadMap[T]): NeoEvent<T> {
    const event: NeoEvent<T> = {
      id: createId('neo-evt'),
      type,
      timestamp: Date.now(),
      payload,
    };

    const style: AssistanceStyle = this.preferences.style;
    const mode = this.preferences.mode;

    switch (type) {
      case 'page:changed': {
        const p = payload as NeoEventPayloadMap['page:changed'];
        const visitedSections = this.state.metrics.visitedSections.includes(p.section)
          ? this.state.metrics.visitedSections
          : [...this.state.metrics.visitedSections, p.section];

        const progressPercent = this.computeProgress(
          this.state.metrics.completedActivities,
          visitedSections,
        );

        const sectionInfo = this.config.sectionDescriptions[p.section];

        this.state = {
          ...this.state,
          currentSection: p.section,
          metrics: {
            ...this.state.metrics,
            visitedSections,
            progressPercent,
            eventLog: this.appendLog(type, `Navigation vers « ${sectionInfo?.title ?? p.section} »`),
          },
        };

        if (
          sectionInfo &&
          !this.state.tourActive &&
          adaptiveEngine.canInterveneSpontaneously(
            mode,
            this.state.adaptive,
            'navigation',
            this.state.lastSpontaneousAt,
          )
        ) {
          this.offerGuidance(
            {
              id: createId('nav'),
              kind: 'navigation',
              title: sectionInfo.title,
              message:
                this.state.adaptive.detailLevel === 1
                  ? sectionInfo.summary
                  : `${sectionInfo.summary} ${sectionInfo.nextHint}`,
              targetSelector: sectionInfo.targetSelector,
              actionLabel: 'Voir l’élément',
              dismissLabel: 'Fermer',
              showArrow: false,
              priority: 'low',
              createdAt: Date.now(),
              actionType: 'focus-target',
            },
            'assistance',
            true,
          );
          return event;
        }

        if (mode !== 'silencieux' && !this.state.tourActive) {
          this.state = { ...this.state, emotion: 'repos' };
        }
        this.emitState();
        break;
      }

      case 'user:idle': {
        const p = payload as NeoEventPayloadMap['user:idle'];
        const alreadyNotified = Boolean(this.state.idleNotifiedForSection[p.section]);

        this.state = {
          ...this.state,
          metrics: {
            ...this.state.metrics,
            eventLog: this.appendLog(
              type,
              `Inactivité détectée (${Math.round(p.durationMs / 1000)}s) sur ${p.section}`,
            ),
          },
        };

        if (alreadyNotified) {
          if (mode !== 'silencieux' && this.state.emotion !== 'sommeil') {
            this.state = { ...this.state, emotion: 'sommeil' };
            this.emitState();
          }
          return event;
        }

        if (
          adaptiveEngine.canInterveneSpontaneously(
            mode,
            this.state.adaptive,
            'idle',
            this.state.lastSpontaneousAt,
          )
        ) {
          const sectionInfo = this.config.sectionDescriptions[p.section];
          const msg = formatByStyle(style, {
            bienveillant: "Besoin d'un petit coup de pouce ? Je peux vous orienter sur cette section.",
            concis: 'Besoin d’aide sur cette étape ?',
            technique: `Inactivité mesurée (${Math.round(p.durationMs / 1000)}s). Indice contextuel disponible.`,
            ludique: 'Je veille au grain ! Un indice pour débloquer la suite ?',
          });

          this.state = {
            ...this.state,
            idleNotifiedForSection: {
              ...this.state.idleNotifiedForSection,
              [p.section]: true,
            },
          };

          this.offerGuidance(
            {
              id: createId('idle'),
              kind: 'idle',
              title: 'Un petit coup de pouce ?',
              message: msg,
              detail: sectionInfo?.nextHint,
              targetSelector: p.targetId
                ? `[data-neo-target="${p.targetId}"]`
                : sectionInfo?.targetSelector,
              actionLabel: 'Voir la piste',
              dismissLabel: 'Non merci',
              showArrow: true,
              priority: 'low',
              createdAt: Date.now(),
              actionType: 'focus-target',
            },
            'attente',
            true,
          );
          return event;
        }

        if (mode !== 'silencieux') {
          this.state = { ...this.state, emotion: 'sommeil' };
        }
        this.emitState();
        break;
      }

      case 'user:active': {
        if (this.state.emotion === 'sommeil' && mode !== 'silencieux') {
          this.state = { ...this.state, emotion: 'repos' };
          this.emitState();
        }
        break;
      }

      case 'form:error': {
        const p = payload as NeoEventPayloadMap['form:error'];
        const streakKey = `form:${p.fieldId}`;
        const nextStreak = (this.state.errorStreaks[streakKey] ?? 0) + 1;

        this.state = {
          ...this.state,
          errorStreaks: {
            ...this.state.errorStreaks,
            [streakKey]: nextStreak,
          },
          metrics: {
            ...this.state.metrics,
            eventLog: this.appendLog(
              type,
              `Erreur sur « ${p.fieldLabel} » (tentative ${nextStreak})`,
            ),
          },
        };

        if (
          adaptiveEngine.canInterveneSpontaneously(
            mode,
            this.state.adaptive,
            'error',
            this.state.lastSpontaneousAt,
          )
        ) {
          const progressiveHint = this.buildFormHint(p.fieldId, p.errorType, nextStreak, p.message);
          this.offerGuidance(
            {
              id: createId('err'),
              kind: 'error',
              title:
                nextStreak >= 2
                  ? `Indice renforcé (${nextStreak}e essai)`
                  : `Vérification : ${p.fieldLabel}`,
              message: progressiveHint.message,
              detail: progressiveHint.detail,
              targetSelector: p.targetSelector,
              actionLabel: 'Corriger ce champ',
              dismissLabel: 'Fermer',
              showArrow: true,
              priority: 'high',
              createdAt: Date.now(),
              actionType: 'focus-target',
            },
            'erreur',
            true,
          );
          return event;
        }

        this.emitState();
        break;
      }

      case 'form:success': {
        const p = payload as NeoEventPayloadMap['form:success'];
        const hadErrors = Object.keys(this.state.errorStreaks).some((k) => k.startsWith('form:'));
        const correctedIncrement = p.correctedAfterHelp || hadErrors ? 1 : 0;

        const nextErrorStreaks = { ...this.state.errorStreaks };
        Object.keys(nextErrorStreaks).forEach((k) => {
          if (k.startsWith('form:')) delete nextErrorStreaks[k];
        });

        this.state = {
          ...this.state,
          errorStreaks: nextErrorStreaks,
          metrics: {
            ...this.state.metrics,
            errorsCorrectedAfterHelp:
              this.state.metrics.errorsCorrectedAfterHelp + correctedIncrement,
            eventLog: this.appendLog(type, `Formulaire « ${p.formId} » validé avec succès`),
          },
        };

        if (
          adaptiveEngine.canInterveneSpontaneously(
            mode,
            this.state.adaptive,
            'success',
            this.state.lastSpontaneousAt,
          )
        ) {
          const msg = formatByStyle(style, {
            bienveillant:
              p.message ?? 'Bravo ! Toutes vos informations sont correctement validées.',
            concis: 'Formulaire validé.',
            technique: 'Validation complète réussie. Aucune anomalie détectée.',
            ludique: 'Parfait ! Formulaire validé sans fausse note !',
          });

          this.offerGuidance(
            {
              id: createId('ok'),
              kind: 'success',
              title: 'Validation réussie !',
              message: msg,
              dismissLabel: 'Super',
              priority: 'medium',
              createdAt: Date.now(),
              actionType: 'acknowledge',
            },
            'reussite',
            true,
          );
          return event;
        }

        this.emitState();
        break;
      }

      case 'quiz:incorrect': {
        const p = payload as NeoEventPayloadMap['quiz:incorrect'];
        const streakKey = `quiz:${p.questionId}`;
        const attempt = p.attempt || (this.state.errorStreaks[streakKey] ?? 0) + 1;

        this.state = {
          ...this.state,
          errorStreaks: {
            ...this.state.errorStreaks,
            [streakKey]: attempt,
          },
          metrics: {
            ...this.state.metrics,
            eventLog: this.appendLog(type, `Réponse incorrecte au quiz (essai ${attempt})`),
          },
        };

        if (
          adaptiveEngine.canInterveneSpontaneously(
            mode,
            this.state.adaptive,
            'error',
            this.state.lastSpontaneousAt,
          )
        ) {
          const question = QUIZ_QUESTIONS.find((q) => q.id === p.questionId);
          const hintIndex = Math.min(2, Math.max(0, attempt - 1)) as 0 | 1 | 2;
          const hintText =
            p.hint ??
            question?.hints[hintIndex] ??
            'Relisez attentivement les propositions en pensant à l’autonomie de l’utilisateur.';

          this.offerGuidance(
            {
              id: createId('quiz-err'),
              kind: 'hint',
              title: attempt >= 2 ? `Indice précis (essai ${attempt})` : 'Ce n’est pas tout à fait ça',
              message: hintText,
              targetSelector: p.targetSelector,
              actionLabel: 'Réessayer',
              dismissLabel: 'Fermer',
              showArrow: Boolean(p.targetSelector),
              priority: 'high',
              createdAt: Date.now(),
              actionType: 'focus-target',
            },
            attempt >= 2 ? 'reflexion' : 'erreur',
            true,
          );
          return event;
        }

        this.emitState();
        break;
      }

      case 'quiz:correct': {
        const p = payload as NeoEventPayloadMap['quiz:correct'];
        const streakKey = `quiz:${p.questionId}`;
        const hadAttempt = (this.state.errorStreaks[streakKey] ?? 0) > 0;
        const nextStreaks = { ...this.state.errorStreaks };
        delete nextStreaks[streakKey];

        this.state = {
          ...this.state,
          errorStreaks: nextStreaks,
          metrics: {
            ...this.state.metrics,
            errorsCorrectedAfterHelp:
              this.state.metrics.errorsCorrectedAfterHelp + (hadAttempt || p.correctedAfterHelp ? 1 : 0),
            eventLog: this.appendLog(type, `Bonne réponse au quiz (${p.questionId})`),
          },
        };

        if (
          adaptiveEngine.canInterveneSpontaneously(
            mode,
            this.state.adaptive,
            'success',
            this.state.lastSpontaneousAt,
          )
        ) {
          this.offerGuidance(
            {
              id: createId('quiz-ok'),
              kind: 'success',
              title: 'Excellente réponse !',
              message: formatByStyle(style, {
                bienveillant: 'Bien joué ! Vous maîtrisez les principes d’un compagnon respectueux.',
                concis: 'Bonne réponse validée.',
                technique: 'Critère UX/accessibilité vérifié avec succès.',
                ludique: 'Dans le mille ! On passe à la suite ?',
              }),
              dismissLabel: 'Continuer',
              priority: 'medium',
              createdAt: Date.now(),
              actionType: 'acknowledge',
            },
            'reussite',
            true,
          );
          return event;
        }

        this.emitState();
        break;
      }

      case 'task:completed': {
        const p = payload as NeoEventPayloadMap['task:completed'];
        const completed = this.state.metrics.completedActivities.includes(p.taskId)
          ? this.state.metrics.completedActivities
          : [...this.state.metrics.completedActivities, p.taskId];
        const progressPercent = this.computeProgress(completed, this.state.metrics.visitedSections);

        this.state = {
          ...this.state,
          metrics: {
            ...this.state.metrics,
            completedActivities: completed,
            progressPercent,
            eventLog: this.appendLog(type, `Activité terminée : ${p.title}`),
          },
        };

        const remaining = TOTAL_LAB_ACTIVITIES - completed.length;
        const nextStepMessage =
          remaining > 0
            ? `Activité « ${p.title} » terminée ! Il reste ${remaining} scénario(s) à explorer ou consultez votre Tableau de bord.`
            : `Félicitations ! Vous avez complété tous les scénarios du laboratoire (${progressPercent} % de progression).`;

        if (
          adaptiveEngine.canInterveneSpontaneously(
            mode,
            this.state.adaptive,
            'success',
            this.state.lastSpontaneousAt,
          )
        ) {
          this.offerGuidance(
            {
              id: createId('task-ok'),
              kind: 'progression',
              title: 'Étape accomplie !',
              message: nextStepMessage,
              actionLabel: remaining === 0 ? 'Voir le Tableau de bord' : 'Continuer',
              dismissLabel: 'Fermer',
              priority: 'medium',
              createdAt: Date.now(),
              actionType: remaining === 0 ? 'navigate-lab' : 'acknowledge',
              nextSection: remaining === 0 ? 'tableau-de-bord' : undefined,
            },
            'reussite',
            true,
          );
          return event;
        }

        this.emitState();
        break;
      }

      case 'help:requested': {
        const p = payload as NeoEventPayloadMap['help:requested'];
        if (mode === 'desactive') {
          return event;
        }

        const nextAdaptive = adaptiveEngine.recordHelpRequest(this.state.adaptive);
        const sectionInfo = this.config.sectionDescriptions[p.section];

        this.state = {
          ...this.state,
          adaptive: nextAdaptive,
          metrics: {
            ...this.state.metrics,
            eventLog: this.appendLog(type, `Aide demandée manuellement (${p.section})`),
          },
        };

        // En mode silencieux, même un clic manuel reste sobre mais répond si l'utilisateur le demande explicitement
        const title = sectionInfo ? `Aide • ${sectionInfo.title}` : 'Assistance contextuelle';
        const message = sectionInfo
          ? `${sectionInfo.summary} ${sectionInfo.nextHint}`
          : 'Cliquez sur n’importe quelle activité du laboratoire pour me voir analyser le contexte en temps réel.';

        this.offerGuidance(
          {
            id: createId('help'),
            kind: 'help',
            title,
            message,
            detail: `Progression actuelle : ${this.state.metrics.progressPercent} % (${this.state.metrics.completedActivities.length}/${TOTAL_LAB_ACTIVITIES} activités).`,
            targetSelector: sectionInfo?.targetSelector,
            actionLabel: sectionInfo?.targetSelector ? 'Me montrer' : 'Compris',
            dismissLabel: 'Fermer',
            showArrow: Boolean(sectionInfo?.targetSelector),
            priority: 'high',
            createdAt: Date.now(),
            actionType: sectionInfo?.targetSelector ? 'focus-target' : 'acknowledge',
          },
          'assistance',
          false,
        );
        return event;
      }

      case 'guidance:accepted': {
        const p = payload as NeoEventPayloadMap['guidance:accepted'];
        const nextAdaptive = adaptiveEngine.recordAcceptance(this.state.adaptive);

        this.state = {
          ...this.state,
          adaptive: nextAdaptive,
          emotion: 'assistance',
          metrics: {
            ...this.state.metrics,
            assistanceAccepted: this.state.metrics.assistanceAccepted + 1,
            eventLog: this.appendLog(type, `Assistance acceptée (${p.kind})`),
          },
        };
        this.emitState();
        break;
      }

      case 'guidance:dismissed': {
        const p = payload as NeoEventPayloadMap['guidance:dismissed'];
        const isRefusal = p.reason === 'refused';
        const nextAdaptive = isRefusal
          ? adaptiveEngine.recordRefusal(this.state.adaptive)
          : this.state.adaptive;

        this.state = {
          ...this.state,
          adaptive: nextAdaptive,
          guidance: null,
          tourActive: false,
          emotion: mode === 'silencieux' ? 'silence' : 'repos',
          metrics: {
            ...this.state.metrics,
            assistanceRefused:
              this.state.metrics.assistanceRefused + (isRefusal ? 1 : 0),
            eventLog: this.appendLog(
              type,
              isRefusal ? 'Proposition d’aide refusée (fréquence adaptée)' : 'Indication fermée',
            ),
          },
        };
        this.emitState();
        break;
      }

      case 'tour:started': {
        const p = payload as NeoEventPayloadMap['tour:started'];
        const idx = Math.max(0, Math.min(GUIDED_TOUR_STEPS.length - 1, p.stepIndex));
        const step = GUIDED_TOUR_STEPS[idx];
        const isFinal = Boolean(step.isFinal);
        this.state = {
          ...this.state,
          tourActive: true,
          tourStepIndex: idx,
          emotion: isFinal ? 'reussite' : 'accueil',
          guidance: {
            id: createId('tour'),
            kind: 'tour',
            title: step.title,
            message: step.message,
            targetSelector: step.targetSelector,
            actionLabel: isFinal ? 'Explorer librement' : 'Suivant',
            dismissLabel: 'Quitter la visite',
            showArrow: Boolean(step.targetSelector),
            priority: 'high',
            createdAt: Date.now(),
            actionType: 'next-step',
            nextSection: step.section,
            tourMeta: {
              stepIndex: idx,
              totalSteps: GUIDED_TOUR_STEPS.length,
            },
          },
          metrics: {
            ...this.state.metrics,
            eventLog: this.appendLog(type, 'Visite guidée interactive démarrée'),
          },
        };
        this.emitState();
        break;
      }

      case 'tour:step': {
        const p = payload as NeoEventPayloadMap['tour:step'];
        const step = GUIDED_TOUR_STEPS[p.stepIndex];
        if (!step) {
          this.state = {
            ...this.state,
            tourActive: false,
            guidance: null,
            emotion: mode === 'silencieux' ? 'silence' : 'repos',
          };
          this.emitState();
          return event;
        }

        const isFinal = Boolean(step.isFinal);
        let nextMetrics = this.state.metrics;

        if (isFinal) {
          const completed = this.state.metrics.completedActivities.includes('lab-mission')
            ? this.state.metrics.completedActivities
            : [...this.state.metrics.completedActivities, 'lab-mission'];
          const progressPercent = this.computeProgress(completed, this.state.metrics.visitedSections);
          nextMetrics = {
            ...this.state.metrics,
            completedActivities: completed,
            progressPercent,
            eventLog: this.appendLog('task:completed', 'Activité terminée : Visite guidée interactive'),
          };
        }

        this.state = {
          ...this.state,
          tourActive: true,
          tourStepIndex: p.stepIndex,
          emotion: isFinal ? 'reussite' : 'assistance',
          metrics: nextMetrics,
          guidance: {
            id: createId('tour'),
            kind: 'tour',
            title: step.title,
            message: step.message,
            targetSelector: step.targetSelector,
            actionLabel: isFinal ? 'Explorer librement' : 'Suivant',
            dismissLabel: 'Quitter la visite',
            showArrow: Boolean(step.targetSelector),
            priority: 'high',
            createdAt: Date.now(),
            actionType: 'next-step',
            nextSection: step.section,
            tourMeta: {
              stepIndex: p.stepIndex,
              totalSteps: GUIDED_TOUR_STEPS.length,
            },
          },
        };
        this.emitState();
        break;
      }
    }

    return event;
  }

  private buildFormHint(
    fieldId: string,
    errorType: string,
    attempt: number,
    fallback?: string,
  ): { message: string; detail?: string } {
    if (fieldId === 'email') {
      if (errorType === 'missing-at') {
        if (attempt === 1) {
          return {
            message: 'Votre adresse e-mail semble incomplète. Vérifiez la présence du symbole @.',
          };
        }
        if (attempt === 2) {
          return {
            message:
              'Une adresse e-mail doit contenir « @ » suivi d’un nom de domaine (ex. : prenom@cesi.fr).',
            detail: 'Ajoutez @ puis le domaine après votre identifiant.',
          };
        }
        return {
          message:
            'Indice complet : saisissez par exemple « etudiant@cesi.fr » avec un @ et un point dans le domaine.',
          detail: 'Format attendu : nom@domaine.extension',
        };
      }
      if (errorType === 'missing-domain') {
        return {
          message:
            attempt >= 2
              ? 'Il manque l’extension après le domaine (par exemple « .fr » ou « .org »).'
              : 'Le nom de domaine après @ paraît incomplet. Vérifiez la présence d’un point.',
        };
      }
    }

    if (fieldId === 'password') {
      if (errorType === 'password-length-and-special') {
        return attempt >= 2
          ? {
              message:
                'Deux critères manquent encore : allongez votre mot de passe à 8 caractères minimum et ajoutez un symbole spécial (@, #, !, $, % ou &).',
              detail: 'Critères : 8 caractères minimum + 1 caractère spécial.',
            }
          : {
              message:
                'Votre mot de passe est incomplet : il doit contenir au moins 8 caractères et au moins un caractère spécial (par exemple @, #, !, $, % ou &).',
            };
      }
      if (errorType === 'password-too-short') {
        return attempt >= 2
          ? {
              message:
                'Le caractère spécial est bien présent, il ne reste qu’à allonger votre mot de passe pour atteindre au moins 8 caractères.',
              detail: 'Longueur requise : 8 caractères minimum.',
            }
          : {
              message:
                'Votre mot de passe contient bien un caractère spécial, mais il doit comporter au moins 8 caractères.',
            };
      }
      if (errorType === 'password-missing-special') {
        return attempt >= 2
          ? {
              message:
                'La longueur est suffisante, ajoutez simplement un symbole spécial comme @, #, !, $, % ou & pour valider le mot de passe.',
              detail: 'Condition manquante : 1 caractère spécial.',
            }
          : {
              message:
                'La longueur de 8 caractères est respectée, mais il manque au moins un caractère spécial (par exemple @, #, !, $, % ou &).',
            };
      }
      return {
        message:
          'Le mot de passe doit contenir au moins 8 caractères et au moins un caractère spécial (@, #, !, $, % ou &).',
      };
    }

    if (fieldId === 'fullname') {
      return {
        message:
          attempt >= 2
            ? 'Indiquez votre prénom ou pseudonyme (minimum 2 lettres, sans chiffres).'
            : 'Merci de renseigner un nom d’au moins 2 caractères.',
      };
    }

    if (fieldId === 'confirmPassword') {
      if (errorType === 'empty-confirm') {
        return {
          message:
            'Veuillez saisir une seconde fois votre mot de passe dans le champ « Confirmer le mot de passe ».',
        };
      }
      if (attempt >= 2) {
        return {
          message:
            'Les deux mots de passe diffèrent toujours. Cliquez sur l’icône œil des deux champs pour comparer les caractères saisis.',
          detail: 'Vérifiez les majuscules, chiffres et éventuels espaces.',
        };
      }
      return {
        message:
          'Les deux mots de passe ne sont pas identiques. Vérifiez votre saisie dans « Confirmer le mot de passe ».',
      };
    }

    return {
      message: fallback ?? 'Une erreur a été détectée dans ce champ. Vérifiez votre saisie.',
    };
  }
}
