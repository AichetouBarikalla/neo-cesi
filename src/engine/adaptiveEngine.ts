import type { AdaptiveProfile, InterventionMode } from '../types/neo';

export const DEFAULT_ADAPTIVE_PROFILE: AdaptiveProfile = {
  frequencyMultiplier: 1.0,
  detailLevel: 2,
  consecutiveRefusals: 0,
  totalRefusals: 0,
  totalHelpRequests: 0,
  totalAccepted: 0,
  spontaneousCooldownMs: 12000,
  statusLabel: 'Équilibré',
};

function computeStatusLabel(multiplier: number, detailLevel: 1 | 2 | 3): string {
  if (multiplier <= 0.5) return 'Ultra-discret (refus détectés)';
  if (multiplier < 0.85) return 'Discret (fréquence réduite)';
  if (detailLevel === 3 && multiplier >= 1.15) return 'Accompagnement enrichi';
  return 'Équilibré';
}

/**
 * Moteur d'assistance adaptative 100 % local (sans IA externe).
 * Ajuste la fréquence et la richesse des indices selon les refus et demandes,
 * tout en respectant strictement le mode explicite choisi par l'utilisateur.
 */
export const adaptiveEngine = {
  recordRefusal(profile: AdaptiveProfile): AdaptiveProfile {
    const consecutiveRefusals = profile.consecutiveRefusals + 1;
    const totalRefusals = profile.totalRefusals + 1;
    const penalty = consecutiveRefusals >= 2 ? 0.25 : 0.15;
    const frequencyMultiplier = Math.max(0.25, Number((profile.frequencyMultiplier - penalty).toFixed(2)));
    const detailLevel: 1 | 2 | 3 = consecutiveRefusals >= 2 ? 1 : profile.detailLevel;
    const spontaneousCooldownMs = Math.min(60000, Math.round(12000 / frequencyMultiplier));

    return {
      ...profile,
      frequencyMultiplier,
      detailLevel,
      consecutiveRefusals,
      totalRefusals,
      spontaneousCooldownMs,
      statusLabel: computeStatusLabel(frequencyMultiplier, detailLevel),
    };
  },

  recordAcceptance(profile: AdaptiveProfile): AdaptiveProfile {
    const frequencyMultiplier = Math.min(1.4, Number((profile.frequencyMultiplier + 0.1).toFixed(2)));
    const detailLevel: 1 | 2 | 3 = profile.detailLevel === 1 ? 2 : profile.detailLevel;
    const spontaneousCooldownMs = Math.max(7000, Math.round(12000 / frequencyMultiplier));

    return {
      ...profile,
      frequencyMultiplier,
      detailLevel,
      consecutiveRefusals: 0,
      totalAccepted: profile.totalAccepted + 1,
      spontaneousCooldownMs,
      statusLabel: computeStatusLabel(frequencyMultiplier, detailLevel),
    };
  },

  recordHelpRequest(profile: AdaptiveProfile): AdaptiveProfile {
    const totalHelpRequests = profile.totalHelpRequests + 1;
    const frequencyMultiplier = Math.min(1.5, Number((profile.frequencyMultiplier + 0.15).toFixed(2)));
    const detailLevel: 1 | 2 | 3 = totalHelpRequests >= 2 ? 3 : 2;
    const spontaneousCooldownMs = Math.max(6000, Math.round(12000 / frequencyMultiplier));

    return {
      ...profile,
      frequencyMultiplier,
      detailLevel,
      consecutiveRefusals: 0,
      totalHelpRequests,
      spontaneousCooldownMs,
      statusLabel: computeStatusLabel(frequencyMultiplier, detailLevel),
    };
  },

  /**
   * Détermine si une intervention spontanée est autorisée compte tenu
   * du mode choisi par l'utilisateur ET du profil adaptatif local.
   */
  canInterveneSpontaneously(
    mode: InterventionMode,
    profile: AdaptiveProfile,
    kind: 'welcome' | 'idle' | 'error' | 'navigation' | 'success',
    lastSpontaneousAt: number,
    now: number = Date.now(),
  ): boolean {
    if (mode === 'desactive' || mode === 'silencieux' || mode === 'manuel') {
      return false;
    }

    if (mode === 'discret') {
      // En mode discret : uniquement les erreurs réelles ou réussites majeures (pas de navigation ni inactivité répétée)
      if (kind === 'navigation') return false;
      if (kind === 'idle' && profile.consecutiveRefusals >= 1) return false;
    }

    // Si l'utilisateur a refusé plusieurs aides récemment, on bloque les messages de navigation/idle
    if (profile.consecutiveRefusals >= 2 && (kind === 'navigation' || kind === 'idle')) {
      return false;
    }

    // Les erreurs critiques contournent le cooldown de confort (sauf si refusé massivement sur idle)
    if (kind === 'error' || kind === 'success' || kind === 'welcome') {
      return true;
    }

    return now - lastSpontaneousAt >= profile.spontaneousCooldownMs;
  },
};
