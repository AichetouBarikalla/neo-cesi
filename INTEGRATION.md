# INTEGRATION.md — Guide d'intégration au Défi National

**NÉO** a été conçu dès l'origine pour s'intégrer en quelques minutes dans l'application finale du défi national de la **Nuit de l'Info 2026**, quel que soit le sujet révélé le soir de l'événement.

## 1. Principe d'intégration

Le compagnon repose sur trois briques indépendantes :

1. `NeoProvider` (`src/hooks/useNeoCompanion.tsx`) qui encapsule l'application hôte et accepte une prop `config?: NationalChallengeConfig`.
2. `NeoCompanionWidget` et `VisualGuidanceOverlay` qui s'affichent au-dessus de l'application sans bloquer les clics.
3. Le hook `useNeoCompanion()` qui expose `emit(eventType, payload)` à n'importe quel composant métier.

## 2. Configurer le sujet national

Créez un objet `NationalChallengeConfig` pour adapter les intitulés, descriptions de sections et textes de guidage au thème officiel :

```tsx
import { NeoProvider } from './hooks/useNeoCompanion';
import { NeoCompanionWidget } from './components/Mascot/NeoCompanionWidget';
import { VisualGuidanceOverlay } from './components/Guidance/VisualGuidanceOverlay';
import type { NationalChallengeConfig } from './types/neo';

const configNationale: NationalChallengeConfig = {
  appName: 'Application Défi National 2026',
  challengeSubtitle: "Nuit de l'Info 2026",
  defaultMascotName: 'NÉO',
  sectionDescriptions: {
    accueil: {
      title: 'Page principale',
      summary: 'Bienvenue sur notre plateforme nationale.',
      nextHint: 'Commencez par explorer le module principal.',
      targetSelector: '[data-neo-target="main-cta"]',
    },
  },
};

export function RootApp() {
  return (
    <NeoProvider config={configNationale}>
      {/* Vos pages du défi national */}
      <VisualGuidanceOverlay />
      <NeoCompanionWidget onOpenSettings={() => {}} />
    </NeoProvider>
  );
}
```

## 3. Émettre des événements depuis un composant externe

Ajoutez simplement un attribut `data-neo-target="..."` sur les éléments que NÉO peut mettre en surbrillance, puis appelez `emit(...)` :

```tsx
import { useNeoCompanion } from './hooks/useNeoCompanion';

export function MonComposantNational() {
  const { emit } = useNeoCompanion();

  const onFormError = () => {
    emit('form:error', {
      fieldId: 'email',
      fieldLabel: 'Adresse e-mail',
      errorType: 'missing-at',
      targetSelector: '[data-neo-target="mon-email"]',
    });
  };

  const onTaskDone = () => {
    emit('task:completed', {
      taskId: 'mission-nationale',
      title: 'Défi principal accompli',
    });
  };

  return (
    <div>
      <input data-neo-target="mon-email" type="email" />
      <button onClick={onFormError}>Simuler erreur</button>
      <button onClick={onTaskDone}>Valider mission</button>
    </div>
  );
}
```

## 4. Catalogue complet des événements supportés

| Événement | Usage |
|---|---|
| `page:changed` | Changement de page ou de section |
| `user:idle` | Période d'inactivité ou blocage détecté |
| `form:error` | Erreur de validation sur un champ (escalade automatique si répétée) |
| `form:success` | Formulaire validé avec succès |
| `quiz:incorrect` | Mauvaise réponse à un quiz (indice progressif selon `attempt`) |
| `quiz:correct` | Bonne réponse à un quiz |
| `task:completed` | Accomplissement d'une étape ou activité |
| `help:requested` | Demande manuelle d'aide (clic, bouton ou raccourci) |
