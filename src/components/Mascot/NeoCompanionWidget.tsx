import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  EyeOff,
  HelpCircle,
  Move,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useNeoCompanion } from '../../hooks/useNeoCompanion';
import { NeoAvatar } from './NeoAvatar';

interface NeoCompanionWidgetProps {
  onOpenSettings: () => void;
}

const SIZE_MAP = {
  petite: 76,
  normale: 100,
  grande: 124,
} as const;

const POSITION_CLASSES = {
  'bottom-right': 'bottom-4 right-4 sm:bottom-6 sm:right-6 items-end',
  'bottom-left': 'bottom-4 left-4 sm:bottom-6 sm:left-6 items-start',
  'top-right': 'top-20 right-4 sm:right-6 items-end',
  'top-left': 'top-20 left-4 sm:left-6 items-start',
} as const;

const MODE_LABELS = {
  proactif: 'Proactif',
  discret: 'Discret',
  manuel: 'Manuel',
  silencieux: 'Silencieux',
  desactive: 'Désactivé',
} as const;

/**
 * Widget compagnon flottant NÉO : avatar animé, bulle de communication élégante,
 * actions rapides respectueuses et déplacement libre.
 */
export function NeoCompanionWidget({ onOpenSettings }: NeoCompanionWidgetProps) {
  const {
    preferences,
    engineState,
    effectiveReducedMotion,
    requestHelp,
    acceptGuidance,
    dismissGuidance,
    startTour,
    nextTourStep,
    prevTourStep,
    quitTour,
    updatePreferences,
    speakCurrentGuidance,
  } = useNeoCompanion();

  const [showQuickMenu, setShowQuickMenu] = useState(false);

  if (preferences.mode === 'desactive') {
    return null;
  }

  const guidance = engineState.guidance;
  const isTop = preferences.position.startsWith('top-');
  const isLeft = preferences.position.endsWith('-left');
  const avatarSize = SIZE_MAP[preferences.size];

  const handleToggleSilent = () => {
    const nextMode = preferences.mode === 'silencieux' ? 'proactif' : 'silencieux';
    updatePreferences({ mode: nextMode });
  };

  const handleCyclePosition = () => {
    const order = ['bottom-right', 'bottom-left', 'top-left', 'top-right'] as const;
    const idx = order.indexOf(preferences.position);
    const next = order[(idx + 1) % order.length];
    updatePreferences({ position: next, dragOffset: { x: 0, y: 0 } });
  };

  return (
    <motion.aside
      aria-label={`Compagnon d'interface ${preferences.name}`}
      drag
      dragMomentum={false}
      dragElastic={0.08}
      onDragEnd={(_event, info) => {
        updatePreferences({
          dragOffset: {
            x: preferences.dragOffset.x + info.offset.x,
            y: preferences.dragOffset.y + info.offset.y,
          },
        });
      }}
      initial={false}
      animate={{ x: preferences.dragOffset.x, y: preferences.dragOffset.y }}
      className={`fixed z-50 flex flex-col gap-3 max-w-[calc(100vw-2rem)] ${POSITION_CLASSES[preferences.position]}`}
    >
      {/* Bulle de communication contextuelle */}
      <AnimatePresence mode="wait">
        {guidance && (
          <motion.div
            key={guidance.id}
            role="status"
            aria-live="polite"
            initial={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, y: isTop ? -10 : 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={effectiveReducedMotion ? { opacity: 0 } : { opacity: 0, y: isTop ? -8 : 10, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className={`neo-bubble w-[min(22rem,calc(100vw-2rem))] rounded-2xl p-4 ${
              isTop ? 'order-2' : 'order-1'
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: preferences.colors.accent }}
                />
                <h3 className="text-sm font-semibold tracking-tight truncate">
                  {guidance.title}
                </h3>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {preferences.voiceEnabled && (
                  <button
                    type="button"
                    onClick={speakCurrentGuidance}
                    className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-cyan-300 transition-colors"
                    aria-label="Relire le message à voix haute"
                    title="Relire à voix haute"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismissGuidance(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                  aria-label="Fermer la bulle d'assistance"
                  title="Fermer (Échap)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-sm leading-relaxed opacity-90">{guidance.message}</p>

            {guidance.detail && (
              <p className="mt-2 text-xs px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-400/20 opacity-90">
                {guidance.detail}
              </p>
            )}

            {guidance.kind === 'tour' && guidance.tourMeta && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-medium opacity-80">
                  <span>Progression de la visite</span>
                  <span className="font-mono font-semibold text-cyan-400">
                    {guidance.tourMeta.stepIndex + 1} / {guidance.tourMeta.totalSteps}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={guidance.tourMeta.stepIndex + 1}
                  aria-valuemin={1}
                  aria-valuemax={guidance.tourMeta.totalSteps}
                  aria-label="Progression de la visite guidée"
                  className="h-1.5 rounded-full bg-slate-500/25 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((guidance.tourMeta.stepIndex + 1) / guidance.tourMeta.totalSteps) * 100,
                      )}%`,
                      background: `linear-gradient(90deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
                    }}
                  />
                </div>
              </div>
            )}

            {guidance.kind === 'tour' && guidance.tourMeta ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={quitTour}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-xl border border-slate-500/30 hover:bg-slate-500/15 transition-colors cursor-pointer"
                >
                  Quitter la visite
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={prevTourStep}
                    disabled={guidance.tourMeta.stepIndex === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl border border-slate-500/30 hover:bg-slate-500/15 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Précédent
                  </button>

                  {guidance.tourMeta.stepIndex === guidance.tourMeta.totalSteps - 1 && (
                    <button
                      type="button"
                      onClick={startTour}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-xl border border-cyan-400/40 text-cyan-400 hover:bg-cyan-500/12 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Relancer
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={nextTourStep}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl text-white shadow-md transition-transform active:scale-95 cursor-pointer"
                    style={{
                      background: `linear-gradient(135deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
                    }}
                  >
                    {guidance.actionLabel ?? 'Suivant'}
                    {guidance.tourMeta.stepIndex < guidance.tourMeta.totalSteps - 1 && (
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                {guidance.dismissLabel && (
                  <button
                    type="button"
                    onClick={() =>
                      dismissGuidance(
                        guidance.kind === 'welcome' ||
                          guidance.kind === 'idle' ||
                          guidance.kind === 'navigation',
                      )
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-500/30 hover:bg-slate-500/15 transition-colors"
                  >
                    {guidance.dismissLabel}
                  </button>
                )}
                {guidance.actionLabel && (
                  <button
                    type="button"
                    onClick={acceptGuidance}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl text-white shadow-md transition-transform active:scale-95"
                    style={{
                      background: `linear-gradient(135deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {guidance.actionLabel}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock de la mascotte + contrôles rapides */}
      <div
        className={`flex items-center gap-2.5 ${isTop ? 'order-1' : 'order-2'} ${
          isLeft ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <AnimatePresence>
          {showQuickMenu && (
            <motion.div
              initial={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="neo-glass rounded-2xl p-1.5 flex items-center gap-1 shadow-xl"
              role="toolbar"
              aria-label="Actions rapides du compagnon"
            >
              <button
                type="button"
                onClick={() => requestHelp('mascot')}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors"
                title="Demander de l'aide sur cette section (Alt+N)"
                aria-label="Demander de l'aide"
              >
                <HelpCircle className="w-4 h-4 text-cyan-400" />
              </button>
              <button
                type="button"
                onClick={handleCyclePosition}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors"
                title="Changer de coin (ou glisser la mascotte)"
                aria-label="Déplacer la mascotte"
              >
                <Move className="w-4 h-4 text-violet-400" />
              </button>
              <button
                type="button"
                onClick={handleToggleSilent}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors"
                title={
                  preferences.mode === 'silencieux'
                    ? 'Quitter le mode silencieux'
                    : 'Activer le mode silencieux'
                }
                aria-label={
                  preferences.mode === 'silencieux'
                    ? 'Réactiver les interventions'
                    : 'Mettre en mode silencieux'
                }
              >
                {preferences.mode === 'silencieux' ? (
                  <VolumeX className="w-4 h-4 text-amber-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors"
                title="Paramètres de NÉO"
                aria-label="Ouvrir les paramètres de la mascotte"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({ mode: 'desactive' })}
                className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400 transition-colors"
                title="Masquer la mascotte"
                aria-label="Désactiver et masquer la mascotte"
              >
                <EyeOff className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bouton principal de la mascotte */}
        <div className="relative group">
          <button
            type="button"
            onClick={() => requestHelp('mascot')}
            onContextMenu={(e) => {
              e.preventDefault();
              setShowQuickMenu((prev) => !prev);
            }}
            className="relative rounded-full p-1 transition-transform hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer"
            aria-label={`Cliquer pour demander de l'aide à ${preferences.name} (Mode actuel : ${MODE_LABELS[preferences.mode]})`}
            title={`${preferences.name} (${MODE_LABELS[preferences.mode]}) — Cliquez pour de l'aide`}
          >
            <NeoAvatar
              emotion={engineState.emotion}
              colors={preferences.colors}
              sizePx={avatarSize}
              reducedMotion={effectiveReducedMotion}
              name={preferences.name}
            />
          </button>

          {/* Bouton discret d'ouverture du mini-menu */}
          <button
            type="button"
            onClick={() => setShowQuickMenu((prev) => !prev)}
            className="absolute -top-1 -right-1 w-7 h-7 rounded-full neo-glass flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
            aria-expanded={showQuickMenu}
            aria-label="Options rapides de la mascotte"
            title="Options rapides"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          <span className="sr-only">
            Mode {MODE_LABELS[preferences.mode]}
          </span>
        </div>
      </div>
    </motion.aside>
  );
}
