import type { NeoAdaptiveSnapshot, NeoMode, NeoSeverity } from '../types';

export function createDefaultAdaptiveSnapshot(baseFrequency = 1): NeoAdaptiveSnapshot {
  const clamped = Math.max(0.25, Math.min(1.5, Number(baseFrequency.toFixed(2))));
  return {
    frequencyMultiplier: clamped,
    detailLevel: 2,
    consecutiveRefusals: 0,
    totalRefusals: 0,
    totalHelpRequests: 0,
    totalAccepted: 0,
    spontaneousCooldownMs: Math.round(12000 / clamped),
    statusLabel: computeAdaptiveLabel(clamped, 2),
  };
}

function computeAdaptiveLabel(multiplier: number, detailLevel: 1 | 2 | 3): string {
  if (multiplier <= 0.5) return 'Ultra-discret';
  if (multiplier < 0.85) return 'Discret';
  if (detailLevel === 3 && multiplier >= 1.15) return 'Accompagnement enrichi';
  return 'Équilibré';
}

export const sdkAdaptive = {
  recordRefusal(profile: NeoAdaptiveSnapshot): NeoAdaptiveSnapshot {
    const consecutiveRefusals = profile.consecutiveRefusals + 1;
    const penalty = consecutiveRefusals >= 2 ? 0.25 : 0.15;
    const frequencyMultiplier = Math.max(
      0.25,
      Number((profile.frequencyMultiplier - penalty).toFixed(2)),
    );
    const detailLevel: 1 | 2 | 3 = consecutiveRefusals >= 2 ? 1 : profile.detailLevel;
    const spontaneousCooldownMs = Math.min(60000, Math.round(12000 / frequencyMultiplier));
    return {
      ...profile,
      frequencyMultiplier,
      detailLevel,
      consecutiveRefusals,
      totalRefusals: profile.totalRefusals + 1,
      spontaneousCooldownMs,
      statusLabel: computeAdaptiveLabel(frequencyMultiplier, detailLevel),
    };
  },

  recordAcceptance(profile: NeoAdaptiveSnapshot): NeoAdaptiveSnapshot {
    const frequencyMultiplier = Math.min(
      1.4,
      Number((profile.frequencyMultiplier + 0.1).toFixed(2)),
    );
    const detailLevel: 1 | 2 | 3 = profile.detailLevel === 1 ? 2 : profile.detailLevel;
    const spontaneousCooldownMs = Math.max(7000, Math.round(12000 / frequencyMultiplier));
    return {
      ...profile,
      frequencyMultiplier,
      detailLevel,
      consecutiveRefusals: 0,
      totalAccepted: profile.totalAccepted + 1,
      spontaneousCooldownMs,
      statusLabel: computeAdaptiveLabel(frequencyMultiplier, detailLevel),
    };
  },

  recordHelpRequest(profile: NeoAdaptiveSnapshot): NeoAdaptiveSnapshot {
    const totalHelpRequests = profile.totalHelpRequests + 1;
    const frequencyMultiplier = Math.min(
      1.5,
      Number((profile.frequencyMultiplier + 0.15).toFixed(2)),
    );
    const detailLevel: 1 | 2 | 3 = totalHelpRequests >= 2 ? 3 : 2;
    const spontaneousCooldownMs = Math.max(6000, Math.round(12000 / frequencyMultiplier));
    return {
      ...profile,
      frequencyMultiplier,
      detailLevel,
      consecutiveRefusals: 0,
      totalHelpRequests,
      spontaneousCooldownMs,
      statusLabel: computeAdaptiveLabel(frequencyMultiplier, detailLevel),
    };
  },

  canIntervene(
    mode: NeoMode,
    profile: NeoAdaptiveSnapshot,
    kind: 'welcome' | 'idle' | 'error' | 'navigation' | 'success' | 'custom',
    severity: NeoSeverity,
    lastSpontaneousAt: number,
    now = Date.now(),
  ): boolean {
    if (mode === 'desactive' || mode === 'silencieux' || mode === 'manuel') {
      return false;
    }

    if (mode === 'discret') {
      if (kind === 'navigation') return false;
      if (kind === 'idle' && profile.consecutiveRefusals >= 1) return false;
      if (kind === 'custom' && severity === 'low') return false;
    }

    if (profile.consecutiveRefusals >= 2 && (kind === 'navigation' || kind === 'idle')) {
      return false;
    }

    if (kind === 'error' || kind === 'success' || kind === 'welcome' || severity === 'high') {
      return true;
    }

    return now - lastSpontaneousAt >= profile.spontaneousCooldownMs;
  },
};
