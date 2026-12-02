import { Accessibility, Code2, Layers, Lightbulb, Sparkles, Terminal } from 'lucide-react';
import { useNeoCompanion } from '../hooks/useNeoCompanion';

export function AboutSection() {
  const { emit } = useNeoCompanion();

  const integrationSnippet = `// Exemple d'intégration dans l'application du défi national
import { NeoProvider, useNeoCompanion } from './hooks/useNeoCompanion';

function FormulaireNational() {
  const { emit } = useNeoCompanion();

  const handleValidationError = () => {
    emit('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
      targetSelector: '[data-neo-target="national-email"]',
    });
  };
}`;

  const cards = [
    {
      icon: Sparkles,
      title: 'Le défi CESI Arras',
      text: "Conçu pour la Nuit de l'Info 2026, NÉO réinvente la mascotte numérique comme un véritable compagnon d'interface utile, élégant et non intrusif.",
    },
    {
      icon: Lightbulb,
      title: 'Concept du compagnon',
      text: "Contrairement à un chatbot figé ou un widget purement décoratif, NÉO écoute les événements de l'application et n'intervient que lorsque le contexte le justifie.",
    },
    {
      icon: Layers,
      title: "Principes d'ergonomie",
      text: "Guidage non bloquant, escalade progressive des indices en cas d'erreurs répétées, adaptation locale aux refus et respect strict du mode choisi.",
    },
    {
      icon: Accessibility,
      title: 'Accessibilité WCAG 2.2 AA',
      text: 'Navigation complète au clavier (Alt+N / Échap), contrastes maîtrisés en thèmes clair et sombre, attributs ARIA, prefers-reduced-motion et synthèse vocale facultative.',
    },
    {
      icon: Code2,
      title: 'Choix de conception',
      text: "Séparation nette entre l'avatar SVG (NeoAvatar), le moteur contextuel découplé (NeoContextEngine), le moteur adaptatif local et l'application de démonstration.",
    },
    {
      icon: Terminal,
      title: 'Technologies 100 % frontend',
      text: 'React 19, TypeScript strict, Vite, Tailwind CSS, Framer Motion, Lucide Icons, LocalStorage, Web Audio API et Web Speech API — zéro serveur requis.',
    },
  ];

  return (
    <section
      id="section-a-propos"
      aria-labelledby="about-heading"
      className="py-16 sm:py-20 scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-10">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/12 text-sky-400 border border-sky-400/25 mb-3">
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            Architecture & Intégration
          </span>
          <h2 id="about-heading" className="text-3xl sm:text-4xl font-bold tracking-tight">
            À propos du projet & Intégration nationale
          </h2>
          <p className="mt-2 text-sm sm:text-base opacity-80 max-w-3xl">
            Une architecture modulaire prête à être branchée sur n’importe quel sujet national de la
            Nuit de l’Info 2026 via une simple configuration et un bus d’événements standardisé.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.title} className="neo-card rounded-2xl p-6 space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-slate-500/15 text-cyan-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold">{card.title}</h3>
                <p className="text-sm opacity-80 leading-relaxed">{card.text}</p>
              </article>
            );
          })}
        </div>

        {/* Bloc d'intégration au défi national */}
        <div
          data-neo-target="about-integration"
          className="neo-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-xl font-bold">Composant autonome & réutilisable</h3>
            <p className="text-sm opacity-80 leading-relaxed">
              Le moteur contextuel accepte les événements normalisés{' '}
              <code>page:changed</code>, <code>user:idle</code>, <code>form:error</code>,{' '}
              <code>form:success</code>, <code>quiz:incorrect</code>, <code>quiz:correct</code>,{' '}
              <code>task:completed</code> et <code>help:requested</code>. Aucun texte métier n’est
              figé dans le cœur du moteur.
            </p>
            <button
              type="button"
              onClick={() =>
                emit('help:requested', {
                  section: 'a-propos',
                  source: 'external',
                  contextId: 'integration-demo',
                })
              }
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-cyan-400/40 bg-cyan-500/12 hover:bg-cyan-500/20 transition-colors"
            >
              Tester un événement externe simulé
            </button>
          </div>

          <div className="lg:col-span-7">
            <pre className="rounded-2xl p-4 bg-slate-950 text-slate-100 text-xs overflow-x-auto border border-slate-700/60 leading-relaxed">
              <code>{integrationSnippet}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
