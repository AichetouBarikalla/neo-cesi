import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES } from '../../data/neoConfig';
import { DEFAULT_ADAPTIVE_PROFILE } from '../adaptiveEngine';
import { NeoContextEngine } from '../contextEngine';

describe('NeoContextEngine & adaptiveEngine', () => {
  it('1. Accueille l’utilisateur lors de la première visite', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'proactif' });
    engine.triggerFirstVisitWelcome();
    const state = engine.getState();

    expect(state.emotion).toBe('accueil');
    expect(state.guidance?.kind).toBe('welcome');
    expect(state.guidance?.message).toContain('NÉO');
    expect(state.metrics.assistanceOffered).toBe(1);
  });

  it('2 & 3 & 4. Détecte une saisie incorrecte, escalade sur erreurs répétées, puis célèbre la correction', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'proactif' });

    // 1re erreur
    engine.dispatch('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
    });
    const first = engine.getState();
    expect(first.emotion).toBe('erreur');
    expect(first.guidance?.message).toContain('@');

    // 2e erreur répétée -> indice renforcé
    engine.dispatch('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
    });
    const second = engine.getState();
    expect(second.guidance?.title).toContain('2e essai');
    expect(second.guidance?.detail).toBeDefined();

    // 3e erreur répétée -> exemple concret
    engine.dispatch('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
    });
    expect(engine.getState().guidance?.message).toContain('etudiant@cesi.fr');

    // Validation réussie après aide
    engine.dispatch('form:success', { formId: 'inscription' });
    const afterSuccess = engine.getState();
    expect(afterSuccess.emotion).toBe('reussite');
    expect(afterSuccess.metrics.errorsCorrectedAfterHelp).toBe(1);
  });

  it('5. Suit la réussite d’une activité et calcule la progression réelle', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'proactif' });
    engine.dispatch('task:completed', {
      taskId: 'lab-form',
      title: 'Formulaire intelligent',
    });
    const state = engine.getState();
    expect(state.emotion).toBe('reussite');
    expect(state.metrics.completedActivities).toEqual(['lab-form']);
    expect(state.metrics.progressPercent).toBeGreaterThan(0);
  });

  it('6. Répond à une demande manuelle d’aide même en mode manuel', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'manuel' });

    // Une erreur spontanée en mode manuel ne doit pas afficher de bulle
    engine.dispatch('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
    });
    expect(engine.getState().guidance).toBeNull();

    // Une demande explicite doit fonctionner
    engine.dispatch('help:requested', { section: 'laboratoire', source: 'mascot' });
    const state = engine.getState();
    expect(state.emotion).toBe('assistance');
    expect(state.guidance?.kind).toBe('help');
    expect(state.adaptive.totalHelpRequests).toBe(1);
  });

  it('7. Diminue la fréquence après refus d’aide sans modifier le mode explicite', () => {
    const engine = new NeoContextEngine(
      { ...DEFAULT_PREFERENCES, mode: 'proactif' },
      { ...DEFAULT_ADAPTIVE_PROFILE },
    );

    engine.triggerFirstVisitWelcome();
    const g1 = engine.getState().guidance!;
    engine.dispatch('guidance:dismissed', { guidanceId: g1.id, reason: 'refused' });

    engine.dispatch('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
    });
    const g2 = engine.getState().guidance!;
    engine.dispatch('guidance:dismissed', { guidanceId: g2.id, reason: 'refused' });

    const state = engine.getState();
    expect(state.adaptive.totalRefusals).toBe(2);
    expect(state.adaptive.frequencyMultiplier).toBeLessThan(1);
    expect(state.metrics.assistanceRefused).toBe(2);
  });

  it('8. Respecte strictement le mode silencieux et ne répète pas l’inactivité en boucle', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'proactif' });

    engine.dispatch('user:idle', { durationMs: 12000, section: 'accueil' });
    expect(engine.getState().metrics.assistanceOffered).toBe(1);

    // 2e idle sur la même section : ne doit pas re-spammer
    engine.dispatch('user:idle', { durationMs: 12000, section: 'accueil' });
    expect(engine.getState().metrics.assistanceOffered).toBe(1);
    expect(engine.getState().emotion).toBe('sommeil');

    // Passage en mode silencieux
    engine.updatePreferences({ ...DEFAULT_PREFERENCES, mode: 'silencieux' });
    expect(engine.getState().emotion).toBe('silence');
    expect(engine.getState().guidance).toBeNull();

    engine.dispatch('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
    });
    expect(engine.getState().guidance).toBeNull();
  });
});
