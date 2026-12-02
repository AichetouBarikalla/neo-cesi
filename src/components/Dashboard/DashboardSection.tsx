import { Activity, Award, CheckCircle2, Clock, Cpu, HelpCircle, ShieldCheck, Wrench } from 'lucide-react';
import { useNeoCompanion } from '../../hooks/useNeoCompanion';

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Section 4 : Tableau de bord en temps réel.
 * Toutes les valeurs sont calculées à partir des interactions réelles de la session.
 */
export function DashboardSection() {
  const { engineState, preferences, navigateTo } = useNeoCompanion();
  const { metrics, adaptive } = engineState;

  const statCards = [
    {
      label: 'Assistances proposées',
      value: metrics.assistanceOffered,
      icon: HelpCircle,
      color: 'text-cyan-400',
      detail: 'Interventions contextuelles affichées',
    },
    {
      label: 'Assistances acceptées',
      value: metrics.assistanceAccepted,
      icon: CheckCircle2,
      color: 'text-emerald-400',
      detail: `${metrics.assistanceRefused} refus enregistré(s)`,
    },
    {
      label: 'Erreurs corrigées après aide',
      value: metrics.errorsCorrectedAfterHelp,
      icon: Wrench,
      color: 'text-violet-400',
      detail: 'Saisies ou réponses résolues',
    },
    {
      label: 'Activités terminées',
      value: `${metrics.completedActivities.length} / ${metrics.totalActivitiesCount}`,
      icon: Award,
      color: 'text-amber-400',
      detail: 'Scénarios du laboratoire validés',
    },
    {
      label: 'Progression globale',
      value: `${metrics.progressPercent} %`,
      icon: Activity,
      color: 'text-sky-400',
      detail: `${metrics.visitedSections.length} / 5 sections explorées`,
    },
    {
      label: 'Temps dans l’expérience',
      value: formatDuration(metrics.elapsedSeconds),
      icon: Clock,
      color: 'text-teal-400',
      detail: 'Mesure réelle de la session en cours',
    },
  ];

  return (
    <section
      id="section-tableau-de-bord"
      aria-labelledby="dashboard-heading"
      className="py-16 sm:py-20 scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/12 text-cyan-700 dark:text-cyan-400 border border-cyan-500/25 mb-3">
              <Activity className="w-3.5 h-3.5" />
              Mesures réelles de session
            </span>
            <h2 id="dashboard-heading" className="text-3xl sm:text-4xl font-bold tracking-tight">
              Tableau de bord analytique
            </h2>
            <p className="mt-2 text-sm sm:text-base opacity-80 max-w-2xl">
              Aucune donnée n’est simulée ou inventée : chaque compteur ci-dessous reflète vos
              interactions réelles avec {preferences.name} depuis l’ouverture de cette session.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('laboratoire')}
            className="self-start md:self-auto px-4 py-2 rounded-xl text-sm font-semibold border border-cyan-400/35 hover:bg-cyan-500/12 transition-colors"
          >
            Tester de nouveaux scénarios
          </button>
        </div>

        {/* Grille des 6 métriques obligatoires */}
        <div
          data-neo-target="dashboard-metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8"
        >
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.label}
                className="neo-card rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium opacity-75">{card.label}</span>
                  <Icon className={`w-5 h-5 ${card.color}`} aria-hidden="true" />
                </div>
                <div className="text-3xl font-bold font-display tracking-tight">{card.value}</div>
                <p className="mt-1.5 text-xs opacity-70">{card.detail}</p>
              </article>
            );
          })}
        </div>

        {/* Barre de progression & Moteur adaptatif local */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="neo-card rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Cpu className="w-5 h-5 text-violet-400" aria-hidden="true" />
                <h3 className="text-lg font-bold">Moteur d’assistance adaptative locale</h3>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/25">
                {adaptive.statusLabel}
              </span>
            </div>

            <p className="text-sm opacity-80 leading-relaxed">
              Sans aucune IA externe, {preferences.name} ajuste localement sa fréquence et le niveau de
              détail de ses indices selon vos refus et demandes d’aide, sans jamais modifier votre mode
              explicite (actuellement : <strong className="text-cyan-400">{preferences.mode}</strong>).
            </p>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl p-3 bg-slate-500/10 border border-slate-500/15">
                <div className="text-xs opacity-70">Fréquence</div>
                <div className="text-lg font-bold text-cyan-400">
                  ×{adaptive.frequencyMultiplier.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl p-3 bg-slate-500/10 border border-slate-500/15">
                <div className="text-xs opacity-70">Niveau de détail</div>
                <div className="text-lg font-bold text-violet-400">{adaptive.detailLevel} / 3</div>
              </div>
              <div className="rounded-xl p-3 bg-slate-500/10 border border-slate-500/15">
                <div className="text-xs opacity-70">Cooldown</div>
                <div className="text-lg font-bold text-emerald-400">
                  {Math.round(adaptive.spontaneousCooldownMs / 1000)} s
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium opacity-80">Progression globale de la session</span>
                <span className="font-semibold text-cyan-400">{metrics.progressPercent} %</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={metrics.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progression globale dans l’expérience"
                className="h-2.5 rounded-full bg-slate-500/20 overflow-hidden"
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${metrics.progressPercent}%`,
                    background: `linear-gradient(90deg, ${preferences.colors.primary}, ${preferences.colors.accent})`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Journal en temps réel des événements */}
          <div className="neo-card rounded-2xl p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                <h3 className="text-lg font-bold">Flux d’événements contextuels</h3>
              </div>
              <span className="text-xs opacity-70">{metrics.eventLog.length} événement(s)</span>
            </div>

            {metrics.eventLog.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-sm opacity-65 py-8 text-center">
                Aucun événement enregistré pour l’instant. Interagissez avec le site ou le laboratoire
                pour observer le moteur en direct.
              </div>
            ) : (
              <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {metrics.eventLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start justify-between gap-3 text-xs p-2.5 rounded-xl bg-slate-500/8 border border-slate-500/15"
                  >
                    <div className="min-w-0">
                      <span className="inline-block font-mono text-[11px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 mr-2">
                        {entry.type}
                      </span>
                      <span className="opacity-90">{entry.summary}</span>
                    </div>
                    <time className="opacity-55 shrink-0 font-mono">
                      {new Date(entry.timestamp).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
