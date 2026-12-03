import { Palette, Sliders, Sparkles } from 'lucide-react';
import { COLOR_PRESETS, formatByStyle } from '../data/neoConfig';
import { useNeoCompanion } from '../hooks/useNeoCompanion';
import { NeoAvatar } from '../components/Mascot/NeoAvatar';
import type {
  AssistanceStyle,
  InterventionMode,
  MascotPosition,
  MascotSize,
} from '../types/neo';

const STYLES: Array<{ id: AssistanceStyle; label: string }> = [
  { id: 'bienveillant', label: 'Bienveillant' },
  { id: 'concis', label: 'Concis' },
  { id: 'technique', label: 'Technique' },
  { id: 'ludique', label: 'Ludique' },
];

const MODES: Array<{ id: InterventionMode; label: string }> = [
  { id: 'proactif', label: 'Proactif' },
  { id: 'discret', label: 'Discret' },
  { id: 'manuel', label: 'Manuel' },
  { id: 'silencieux', label: 'Silencieux' },
  { id: 'desactive', label: 'Désactivé' },
];

const SIZES: Array<{ id: MascotSize; label: string }> = [
  { id: 'petite', label: 'Petite' },
  { id: 'normale', label: 'Normale' },
  { id: 'grande', label: 'Grande' },
];

const POSITIONS: Array<{ id: MascotPosition; label: string }> = [
  { id: 'bottom-right', label: 'Bas droite' },
  { id: 'bottom-left', label: 'Bas gauche' },
  { id: 'top-right', label: 'Haut droite' },
  { id: 'top-left', label: 'Haut gauche' },
];

export function CustomizationSection() {
  const { preferences, engineState, effectiveReducedMotion, updatePreferences } = useNeoCompanion();

  const liveSampleMessage = formatByStyle(preferences.style, {
    bienveillant: `Je m’appelle ${preferences.name} et je veille à rendre votre parcours fluide et serein.`,
    concis: `${preferences.name} prêt. Assistance ciblée active.`,
    technique: `Instance ${preferences.name} — Mode « ${preferences.mode} », état « ${engineState.emotion} ».`,
    ludique: `Youpi ! ${preferences.name} est prêt pour l’aventure à vos côtés !`,
  });

  return (
    <section
      id="section-personnalisation"
      aria-labelledby="custom-heading"
      className="py-16 sm:py-20 scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/12 text-emerald-400 border border-emerald-400/25 mb-3">
            <Palette className="w-3.5 h-3.5" aria-hidden="true" />
            Rendu immédiat & localStorage
          </span>
          <h2 id="custom-heading" className="text-3xl sm:text-4xl font-bold tracking-tight">
            Personnalisation en temps réel
          </h2>
          <p className="mt-2 text-sm sm:text-base opacity-80 max-w-2xl">
            Adaptez l’apparence, le nom, le ton et la discrétion du compagnon. Chaque modification
            s’applique instantanément et reste mémorisée après rechargement.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Aperçu en direct */}
          <div className="lg:col-span-5 neo-card rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center gap-5">
            <div className="w-full flex items-center justify-between text-xs opacity-75">
              <span>Aperçu instantané</span>
              <span className="font-mono px-2 py-0.5 rounded bg-slate-500/15">
                {preferences.size} • {preferences.mode}
              </span>
            </div>

            <div className="py-4">
              <NeoAvatar
                emotion={preferences.mode === 'silencieux' ? 'silence' : 'accueil'}
                colors={preferences.colors}
                sizePx={
                  preferences.size === 'petite'
                    ? 104
                    : preferences.size === 'grande'
                      ? 160
                      : 132
                }
                reducedMotion={effectiveReducedMotion}
                name={preferences.name}
              />
            </div>

            <div className="w-full neo-glass rounded-2xl p-4 text-left">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                Aperçu du style « {preferences.style} »
              </div>
              <p className="text-sm leading-relaxed opacity-90">{liveSampleMessage}</p>
            </div>
          </div>

          {/* Contrôles */}
          <div
            data-neo-target="custom-studio"
            className="lg:col-span-7 neo-card rounded-3xl p-6 sm:p-8 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="custom-mascot-name" className="block text-sm font-semibold mb-2">
                  Nom du compagnon
                </label>
                <input
                  id="custom-mascot-name"
                  data-neo-target="custom-name-input"
                  type="text"
                  maxLength={20}
                  value={preferences.name}
                  onChange={(e) => updatePreferences({ name: e.target.value || 'NÉO' })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-500/10 border border-slate-500/25 focus:border-cyan-400 outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Style d’assistance</label>
                <div className="grid grid-cols-2 gap-2">
                  {STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => updatePreferences({ style: st.id })}
                      aria-pressed={preferences.style === st.id}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferences.style === st.id
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                          : 'border-slate-500/20 hover:border-slate-400/40'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Couleurs */}
            <div className="space-y-3">
              <span className="block text-sm font-semibold">Couleurs de la mascotte</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {COLOR_PRESETS.map((preset) => {
                  const active = preferences.colors.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updatePreferences({ colors: preset.colors })}
                      aria-pressed={active}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/12'
                          : 'border-slate-500/20 hover:border-slate-400/40'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span
                          className="w-4 h-4 rounded-full border border-white/25"
                          style={{ backgroundColor: preset.colors.primary }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-white/25"
                          style={{ backgroundColor: preset.colors.accent }}
                        />
                      </div>
                      <span className="text-xs font-medium block truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <span>Couleur principale</span>
                  <input
                    type="color"
                    value={preferences.colors.primary}
                    onChange={(e) =>
                      updatePreferences({
                        colors: {
                          ...preferences.colors,
                          presetId: 'custom',
                          primary: e.target.value,
                        },
                      })
                    }
                    className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                  />
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <span>Lumière / Yeux</span>
                  <input
                    type="color"
                    value={preferences.colors.accent}
                    onChange={(e) =>
                      updatePreferences({
                        colors: {
                          ...preferences.colors,
                          presetId: 'custom',
                          accent: e.target.value,
                        },
                      })
                    }
                    className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                  />
                </label>
              </div>
            </div>

            {/* Niveau d'intervention */}
            <div data-neo-target="custom-mode-panel" className="space-y-2.5">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Sliders className="w-4 h-4 text-violet-400" />
                Niveau d’intervention
              </span>
              <div className="flex flex-wrap gap-2">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updatePreferences({ mode: m.id })}
                    aria-pressed={preferences.mode === m.id}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      preferences.mode === m.id
                        ? 'border-violet-500 bg-violet-500/18 text-violet-700 dark:text-violet-300'
                        : 'border-slate-500/20 hover:border-slate-400/40'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Taille & Position */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <span className="block text-sm font-semibold mb-2">Taille</span>
                <div className="grid grid-cols-3 gap-2">
                  {SIZES.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updatePreferences({ size: sz.id })}
                      aria-pressed={preferences.size === sz.id}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferences.size === sz.id
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : 'border-slate-500/20 hover:border-slate-400/40'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold mb-2">Position</span>
                <div className="grid grid-cols-2 gap-2">
                  {POSITIONS.map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() =>
                        updatePreferences({ position: pos.id, dragOffset: { x: 0, y: 0 } })
                      }
                      aria-pressed={preferences.position === pos.id}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferences.position === pos.id
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : 'border-slate-500/20 hover:border-slate-400/40'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
