import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BrainCircuit, Eye, ShieldCheck, Sparkles } from 'lucide-react';
import { useNeoCompanion } from '../hooks/useNeoCompanion';
import { NeoAvatar } from '../components/Mascot/NeoAvatar';
import type { MascotEmotion } from '../types/neo';

const EMOTION_SHOWCASE: Array<{ id: MascotEmotion; label: string; desc: string }> = [
  { id: 'accueil', label: 'Accueil', desc: 'Sourire et salutation' },
  { id: 'repos', label: 'Repos', desc: 'Respiration légère' },
  { id: 'reflexion', label: 'Réflexion', desc: 'Expression concentrée' },
  { id: 'assistance', label: 'Assistance', desc: 'Indication d’un élément' },
  { id: 'erreur', label: 'Erreur', desc: 'Empathie compréhensive' },
  { id: 'reussite', label: 'Réussite', desc: 'Animation de célébration' },
  { id: 'attente', label: 'Attente', desc: 'Patience discrète' },
  { id: 'sommeil', label: 'Sommeil', desc: 'Yeux fermés apaisés' },
  { id: 'silence', label: 'Silence', desc: 'Aucune spontanéité' },
];

export function HomeSection() {
  const {
    preferences,
    effectiveReducedMotion,
    navigateTo,
    startTour,
    engine,
  } = useNeoCompanion();
  const [previewEmotion, setPreviewEmotion] = useState<MascotEmotion>('accueil');

  const handleSelectEmotion = (emotion: MascotEmotion) => {
    setPreviewEmotion(emotion);
    engine.setEmotion(emotion);
  };

  return (
    <section
      id="section-accueil"
      aria-labelledby="hero-title"
      className="relative py-12 sm:py-20 overflow-hidden scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Colonne éditoriale */}
          <motion.div
            initial={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              Nuit de l’Info 2026 • Défi CESI Arras
            </div>

            <h1
              id="hero-title"
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]"
            >
              Une interface qui{' '}
              <span className="neo-gradient-text">vous comprend.</span>
            </h1>

            <p className="text-base sm:text-lg opacity-85 leading-relaxed max-w-2xl">
              Découvrez <strong>{preferences.name}</strong>, un compagnon numérique contextuel pensé
              pour observer vos interactions, éclairer vos blocages avec tact et célébrer vos
              réussites — sans jamais imposer un chatbot intrusif ni voler votre attention.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                data-neo-target="hero-discover-btn"
                onClick={() => navigateTo('laboratoire')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm sm:text-base font-semibold text-white shadow-lg shadow-violet-600/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: `linear-gradient(135deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
                }}
              >
                Découvrir l’expérience
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={startTour}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm sm:text-base font-semibold neo-glass hover:border-cyan-400/50 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Sparkles className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                Rencontrer {preferences.name}
              </button>
            </div>

            <p className="text-xs opacity-70">
              Astuce clavier : appuyez sur <kbd className="px-1.5 py-0.5 rounded bg-slate-500/20 font-mono">Alt + N</kbd> pour solliciter {preferences.name} à tout moment, ou sur <kbd className="px-1.5 py-0.5 rounded bg-slate-500/20 font-mono">Échap</kbd> pour fermer une bulle.
            </p>
          </motion.div>

          {/* Scène interactive de la mascotte */}
          <motion.div
            initial={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            data-neo-target="hero-mascot-stage"
            className="lg:col-span-5 neo-card rounded-3xl p-6 sm:p-7 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-400">
                  Studio d’expression en direct
                </h2>
                <p className="text-xs opacity-75">
                  Testez les 9 états émotionnels de {preferences.name}
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-500/15">
                {EMOTION_SHOWCASE.find((e) => e.id === previewEmotion)?.label}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center py-6 rounded-2xl bg-slate-950/35 border border-slate-500/15 mb-5">
              <NeoAvatar
                emotion={previewEmotion}
                colors={preferences.colors}
                sizePx={148}
                reducedMotion={effectiveReducedMotion}
                name={preferences.name}
              />
              <p className="mt-2 text-xs font-medium text-slate-300">
                {EMOTION_SHOWCASE.find((e) => e.id === previewEmotion)?.desc}
              </p>
            </div>

            <div
              role="group"
              aria-label="Sélecteur d’état émotionnel de démonstration"
              className="grid grid-cols-3 gap-2"
            >
              {EMOTION_SHOWCASE.map((item) => {
                const active = previewEmotion === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectEmotion(item.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                      active
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 shadow-sm'
                        : 'border-slate-500/20 hover:border-slate-400/40 opacity-85'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* 3 Piliers conceptuels */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-14">
          <article className="neo-card rounded-2xl p-6 space-y-2.5 transition-transform hover:-translate-y-1">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
              <Eye className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold">Compréhension contextuelle</h3>
            <p className="text-sm opacity-80 leading-relaxed">
              Détecte les erreurs réelles, les hésitations prolongées et votre progression sans
              jamais afficher de phrases hors-sujet.
            </p>
          </article>

          <article className="neo-card rounded-2xl p-6 space-y-2.5 transition-transform hover:-translate-y-1">
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
              <BrainCircuit className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold">Assistance adaptative locale</h3>
            <p className="text-sm opacity-80 leading-relaxed">
              Moins d’interventions si vous déclinez son aide, davantage d’indices détaillés si vous
              la sollicitez — 100 % côté navigateur.
            </p>
          </article>

          <article className="neo-card rounded-2xl p-6 space-y-2.5 transition-transform hover:-translate-y-1">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold">Contrôle & accessibilité WCAG 2.2</h3>
            <p className="text-sm opacity-80 leading-relaxed">
              5 modes d’intervention, navigation complète au clavier, synthèse vocale facultative et
              respect strict de <code className="text-xs">prefers-reduced-motion</code>.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
