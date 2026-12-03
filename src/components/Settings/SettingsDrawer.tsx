import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BellOff,
  Eye,
  Monitor,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { useNeoCompanion } from '../../hooks/useNeoCompanion';
import type { InterventionMode, MascotPosition, MascotSize } from '../../types/neo';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

const MODES: Array<{ id: InterventionMode; label: string; desc: string }> = [
  {
    id: 'proactif',
    label: 'Mode proactif',
    desc: 'Assistance contextuelle complète : accueil, navigation, erreurs et suggestions.',
  },
  {
    id: 'discret',
    label: 'Mode discret',
    desc: 'Interventions uniquement lorsque nécessaire (erreurs et validations majeures).',
  },
  {
    id: 'manuel',
    label: 'Mode manuel',
    desc: 'Aucune intervention spontanée ; la mascotte répond uniquement lorsque vous cliquez dessus.',
  },
  {
    id: 'silencieux',
    label: 'Mode silencieux',
    desc: 'La mascotte reste visible mais n’émet aucune intervention spontanée ni alerte.',
  },
  {
    id: 'desactive',
    label: 'Mode désactivé',
    desc: 'Masque complètement la mascotte de l’écran.',
  },
];

const POSITIONS: Array<{ id: MascotPosition; label: string }> = [
  { id: 'bottom-right', label: 'Bas droite' },
  { id: 'bottom-left', label: 'Bas gauche' },
  { id: 'top-right', label: 'Haut droite' },
  { id: 'top-left', label: 'Haut gauche' },
];

const SIZES: Array<{ id: MascotSize; label: string }> = [
  { id: 'petite', label: 'Petite' },
  { id: 'normale', label: 'Normale' },
  { id: 'grande', label: 'Grande' },
];

/**
 * Panneau latéral de contrôle total des préférences de NÉO.
 */
export function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const {
    preferences,
    systemPrefersReducedMotion,
    effectiveReducedMotion,
    updatePreferences,
    resetPreferences,
    showMascot,
  } = useNeoCompanion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-drawer-title"
            initial={effectiveReducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={effectiveReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={effectiveReducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-md h-full overflow-y-auto neo-card p-6 flex flex-col gap-6"
          >
            <div className="flex items-center justify-between border-b border-slate-500/20 pb-4">
              <div>
                <h2 id="settings-drawer-title" className="text-lg font-bold">
                  Paramètres de {preferences.name}
                </h2>
                <p className="text-xs opacity-75">
                  Vos préférences sont sauvegardées localement et toujours respectées.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-slate-500/15 transition-colors"
                aria-label="Fermer les paramètres"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {preferences.mode === 'desactive' && (
              <div className="rounded-2xl p-4 bg-violet-500/15 border border-violet-400/30 flex items-center justify-between gap-3">
                <div className="text-sm">
                  <p className="font-semibold">La mascotte est masquée</p>
                  <p className="text-xs opacity-80">Réactivez-la à tout moment en un clic.</p>
                </div>
                <button
                  type="button"
                  onClick={showMascot}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-violet-600 text-white hover:bg-violet-500 transition-colors shrink-0"
                >
                  <Eye className="w-4 h-4" />
                  Réafficher
                </button>
              </div>
            )}

            {/* Modes d'intervention */}
            <section aria-labelledby="settings-modes-title" className="space-y-2.5">
              <h3 id="settings-modes-title" className="text-sm font-semibold uppercase tracking-wider opacity-75">
                Mode d’intervention
              </h3>
              <div className="space-y-2">
                {MODES.map((m) => {
                  const active = preferences.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updatePreferences({ mode: m.id })}
                      aria-pressed={active}
                      className={`w-full text-left p-3 rounded-xl border transition-all ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/12 shadow-sm'
                          : 'border-slate-500/20 hover:border-slate-400/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{m.label}</span>
                        {active && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300">
                            Actif
                          </span>
                        )}
                      </div>
                      <p className="text-xs opacity-75 mt-1">{m.desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Position et taille */}
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider opacity-75 mb-2">
                  Position d’ancrage
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {POSITIONS.map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() =>
                        updatePreferences({ position: pos.id, dragOffset: { x: 0, y: 0 } })
                      }
                      aria-pressed={preferences.position === pos.id}
                      className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                        preferences.position === pos.id
                          ? 'border-cyan-400 bg-cyan-500/12'
                          : 'border-slate-500/20 hover:border-slate-400/40'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider opacity-75 mb-2">
                  Taille de la mascotte
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {SIZES.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updatePreferences({ size: sz.id })}
                      aria-pressed={preferences.size === sz.id}
                      className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                        preferences.size === sz.id
                          ? 'border-violet-400 bg-violet-500/15'
                          : 'border-slate-500/20 hover:border-slate-400/40'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="inactivity-slider" className="font-semibold uppercase tracking-wider opacity-75">
                    Délai avant détection d’inactivité
                  </label>
                  <span className="font-mono font-semibold text-cyan-400">
                    {Math.round(preferences.inactivityDelayMs / 1000)} s
                  </span>
                </div>
                <input
                  id="inactivity-slider"
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={Math.round(preferences.inactivityDelayMs / 1000)}
                  onChange={(e) =>
                    updatePreferences({ inactivityDelayMs: Number(e.target.value) * 1000 })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>
            </section>

            {/* Accessibilité & Audio */}
            <section className="space-y-2.5">
              <h3 className="text-sm font-semibold uppercase tracking-wider opacity-75">
                Accessibilité, thème & audio
              </h3>

              <button
                type="button"
                role="switch"
                aria-checked={preferences.theme === 'dark'}
                onClick={() =>
                  updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })
                }
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-500/20 hover:border-slate-400/40 transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  {preferences.theme === 'dark' ? (
                    <Moon className="w-4 h-4 text-violet-400" />
                  ) : (
                    <Sun className="w-4 h-4 text-amber-500" />
                  )}
                  Thème {preferences.theme === 'dark' ? 'sombre' : 'clair'}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-lg bg-slate-500/15">
                  Basculer
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={preferences.soundEnabled}
                onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-500/20 hover:border-slate-400/40 transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  {preferences.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <BellOff className="w-4 h-4 opacity-70" />
                  )}
                  Sons d’interface discrets
                </span>
                <span className="text-xs font-semibold">
                  {preferences.soundEnabled ? 'Activés' : 'Désactivés'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={preferences.voiceEnabled}
                disabled={!speechSupported}
                onClick={() => updatePreferences({ voiceEnabled: !preferences.voiceEnabled })}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-500/20 hover:border-slate-400/40 transition-colors disabled:opacity-50"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Lecture vocale (Web Speech API)
                </span>
                <span className="text-xs font-semibold">
                  {!speechSupported
                    ? 'Non supportée'
                    : preferences.voiceEnabled
                      ? 'Activée'
                      : 'Désactivée'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={preferences.reducedMotion}
                onClick={() => updatePreferences({ reducedMotion: !preferences.reducedMotion })}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-500/20 hover:border-slate-400/40 transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Monitor className="w-4 h-4 text-violet-400" />
                  Réduire les animations
                </span>
                <span className="text-xs font-semibold">
                  {preferences.reducedMotion ? 'Activé' : 'Désactivé'}
                </span>
              </button>

              {systemPrefersReducedMotion && (
                <p className="text-xs text-cyan-400 px-1">
                  Préférence système « prefers-reduced-motion » détectée et appliquée automatiquement.
                </p>
              )}
            </section>

            {/* Réinitialisation */}
            <div className="mt-auto pt-4 border-t border-slate-500/20">
              <button
                type="button"
                onClick={resetPreferences}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-sm font-semibold transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Réinitialiser toutes les préférences
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
