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

  it('5. Suit la réussite d’une activité et atteint 100 % après les 3 activités du laboratoire', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'proactif' });
    expect(engine.getState().metrics.totalActivitiesCount).toBe(3);

    engine.dispatch('task:completed', {
      taskId: 'lab-form',
      title: 'Formulaire intelligent',
    });
    const state1 = engine.getState();
    expect(state1.emotion).toBe('reussite');
    expect(state1.metrics.completedActivities).toEqual(['lab-form']);
    expect(state1.metrics.progressPercent).toBeGreaterThan(0);
    expect(state1.metrics.progressPercent).toBeLessThan(100);

    engine.dispatch('task:completed', {
      taskId: 'lab-quiz',
      title: 'Mini-quiz UX & Accessibilité',
    });
    expect(engine.getState().metrics.progressPercent).toBeLessThan(100);

    engine.dispatch('task:completed', {
      taskId: 'lab-mission',
      title: 'Visite guidée interactive',
    });
    const state3 = engine.getState();
    expect(state3.metrics.completedActivities).toEqual(['lab-form', 'lab-quiz', 'lab-mission']);
    expect(state3.metrics.progressPercent).toBe(100);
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

  it('Explique précisément la condition manquante du mot de passe sans donner d’exemple à recopier', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'proactif' });

    engine.dispatch('form:error', {
      fieldId: 'password',
      fieldLabel: 'Mot de passe',
      errorType: 'password-missing-special',
    });
    const missingSpecial = engine.getState().guidance?.message ?? '';
    expect(missingSpecial).toContain('caractère spécial');
    expect(missingSpecial).not.toContain('NeoCesi');
    expect(missingSpecial).not.toContain('NuitInfo');

    engine.dispatch('form:error', {
      fieldId: 'password',
      fieldLabel: 'Mot de passe',
      errorType: 'password-too-short',
    });
    const tooShort = engine.getState().guidance?.message ?? '';
    expect(tooShort).toContain('8 caractères');

    engine.dispatch('form:error', {
      fieldId: 'password',
      fieldLabel: 'Mot de passe',
      errorType: 'password-length-and-special',
    });
    const bothMissing = engine.getState().guidance?.message ?? '';
    expect(bothMissing).toContain('8 caractères');
    expect(bothMissing).toMatch(/(caractère|symbole) spécial/i);
  });

  it('Signale les mots de passe non identiques et guide l’utilisateur pour corriger', () => {
    const engine = new NeoContextEngine({ ...DEFAULT_PREFERENCES, mode: 'proactif' });

    engine.dispatch('form:error', {
      fieldId: 'confirmPassword',
      fieldLabel: 'Confirmer le mot de passe',
      errorType: 'password-mismatch',
    });
    const h1 = engine.getState().guidance?.message ?? '';
    expect(engine.getState().emotion).toBe('erreur');
    expect(h1).toContain('pas identiques');

    engine.dispatch('form:error', {
      fieldId: 'confirmPassword',
      fieldLabel: 'Confirmer le mot de passe',
      errorType: 'password-mismatch',
    });
    const h2 = engine.getState().guidance?.message ?? '';
    expect(h2).toContain('icône œil');
  });
});
