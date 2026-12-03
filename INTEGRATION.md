# INTEGRATION.md — Guide d’intégration du SDK universel NÉO

**NÉO** est désormais conçu comme un **SDK universel, modulaire et indépendant** (`src/sdk/`), totalement séparé du site de démonstration CESI.  
Il embarque ses propres styles isolés dans un **Shadow DOM** : aucun conflit CSS avec Tailwind, Bootstrap ou vos feuilles de style existantes, et **aucune dépendance à React** pour la distribution autonome.

---

## 1. Fichiers du SDK et formats distribuables

Après compilation (`npm run build:sdk`), le dossier `dist-sdk/` contient :

- `dist-sdk/neo-sdk.iife.js` : script autonome prêt à l’emploi (`window.NeoCompanion` + Web Component `<neo-companion>`), utilisable dans **HTML/JS classique, Vue, Angular, PHP, Astro, etc.**
- `dist-sdk/neo-sdk.es.js` : module ES standard pour **Vite, Webpack, Next.js, Vue, Angular**.
- `dist-sdk/types/` : déclarations TypeScript (`.d.ts`).
- `src/sdk/react/index.tsx` : adaptateur React / Next.js (`NeoUniversalProvider`, `useNeoSDK`).

---

## 2. Compilation et déploiement du SDK

```bash
# Installer les dépendances (une seule fois)
npm install

# Compiler le SDK universel (génère dist-sdk/neo-sdk.iife.js, neo-sdk.es.js et types/)
npm run build:sdk

# Compiler également l'application de démonstration
npm run build
```

### Hébergement public (CDN / Vercel / GitHub Pages)

Déployez `dist-sdk/neo-sdk.iife.js` sur tout hébergement statique (ou dans le dossier `public/sdk/` de votre projet) et chargez-le avec une simple balise `<script>` :

```html
<script src="https://votre-domaine.vercel.app/neo-sdk.iife.js"></script>
```

### Intégration locale (sans serveur externe)

Copiez `dist-sdk/neo-sdk.iife.js` dans votre projet (ex. `./vendor/neo-sdk.iife.js`) ou importez directement le dossier `src/sdk/` dans un projet TypeScript/Vite.

---

## 3. Intégration dans un site HTML / CSS / JavaScript classique

### Option A — Script JavaScript (`window.NeoCompanion`)

```html
<script src="./dist-sdk/neo-sdk.iife.js"></script>
<script>
  const neo = window.NeoCompanion.init({
    name: 'NÉO',
    lang: 'fr',
    topic: 'Mon application web',
    storageNamespace: 'mon-site-2026',
    theme: 'dark',
    colors: { primary: '#7C3AED', secondary: '#0B1026', accent: '#2DD4BF' },
    autoObserveDom: true,
    welcomeOnFirstVisit: true,
    pages: {
      accueil: {
        title: 'Accueil',
        summary: 'Bienvenue sur notre plateforme.',
        nextHint: 'Complétez le formulaire principal pour démarrer.',
        targetSelector: '#main-form',
      },
    },
  });
</script>
```

### Option B — Web Component `<neo-companion>`

```html
<script src="./dist-sdk/neo-sdk.iife.js"></script>
<neo-companion
  name="NÉO"
  lang="fr"
  theme="dark"
  position="bottom-right"
  size="normale"
  auto-observe="true"
></neo-companion>
```

---

## 4. Intégration dans React / Next.js

Encapsulez votre application avec `NeoUniversalProvider` (compatible App Router Next.js grâce à `'use client'`) :

```tsx
import { NeoUniversalProvider, useNeoSDK } from './sdk/react';
import type { NeoSDKConfig } from './sdk/types';

const config: NeoSDKConfig = {
  name: 'NÉO',
  lang: 'fr',
  topic: 'Sujet National 2026',
  storageNamespace: 'sujet-national-2026',
  autoObserveDom: true,
};

function MonComposant() {
  const { emit, startTour, requestHelp, setMode } = useNeoSDK();

  const onValidationError = () => {
    emit({
      type: 'form:error',
      fieldId: 'postalCode',
      fieldLabel: 'Code postal',
      targetSelector: '#postal-code',
      hints: [
        'Vérifiez le format du code postal.',
        'Saisissez exactement 5 chiffres.',
      ],
    });
  };

  return (
    <div>
      <button onClick={() => startTour('default')}>Visite guidée</button>
      <button onClick={() => requestHelp('accueil')}>Aide</button>
      <button onClick={onValidationError}>Signaler erreur</button>
      <button onClick={() => setMode('silencieux')}>Mode silencieux</button>
    </div>
  );
}

export function App() {
  return (
    <NeoUniversalProvider config={config}>
      <MonComposant />
    </NeoUniversalProvider>
  );
}
```

---

## 5. Intégration dans Vue.js ou Angular

Le bundle `dist-sdk/neo-sdk.es.js` (ou `<neo-companion>`) fonctionne directement :

- **Vue 3 :** importez `initNeo` / `destroyNeo` dans `onMounted` / `onUnmounted`, ou déclarez `<neo-companion>` en tant que Custom Element.
- **Angular :** ajoutez `CUSTOM_ELEMENTS_SCHEMA` dans votre module/composant standalone, importez `neo-sdk.es.js`, puis utilisez `<neo-companion>` ou `initNeo(config)` dans `ngOnInit` et `destroyNeo()` dans `ngOnDestroy`.

---

## 6. Détection automatique & attributs HTML supportés

Lorsque `autoObserveDom: true` est actif, NÉO écoute de manière non intrusive :

- `invalid` / `blur` / `submit` sur les formulaires (Validation HTML5 `required`, `pattern`, `minlength`, `typeMismatch`, `aria-invalid="true"`).
- Attributs optionnels sur vos champs :
  - `data-neo-hints="Indice 1|Indice 2|Indice 3"` (ou `data-neo-hint-1`, `data-neo-hint-2`, `data-neo-hint-3`) : indices progressifs par tentative.
  - `data-neo-error-message="..."` : message personnalisé.
  - `data-neo-activity="nom"` et `data-neo-success="..."` sur `<form>` : célébration automatique en cas de soumission valide.
  - `data-neo-page="id-page"` : signale un changement de page/onglet au clic.
  - `data-neo-help="contexte"` : déclenche une aide ciblée sur la section.
  - `data-neo-sensitive` : garantit qu’un champ sensible n’est jamais lu (en plus de `type="password"` et des attributs `autocomplete` sensibles protégés par défaut).

> **Confidentialité :** NÉO ne collecte, ne stocke et n’affiche jamais la valeur des mots de passe ni des données sensibles.

---

## 7. Configuration des événements personnalisés & règles extensibles

```ts
neo.registerRule({
  id: 'regle-calcul-carbone',
  match: { eventType: 'bilan:erreur', context: 'transport' },
  title: 'Indice bilan carbone',
  hints: [
    'Comparez les émissions par passager-kilomètre.',
    'Les modes collectifs ou doux émettent nettement moins que la voiture individuelle.',
  ],
  severity: 'medium',
  emotion: 'reflexion',
  targetSelector: '#zone-calcul',
});

// Déclenchement depuis l'application hôte
neo.emit({
  type: 'bilan:erreur',
  context: 'transport',
  targetSelector: '#zone-calcul',
});
```

---

## 8. Personnalisation des messages, langues et parcours guidés

```ts
neo.configure({
  name: 'NÉO',
  lang: 'fr', // 'fr' (défaut) ou 'en', ou surcharge via messages
  messages: {
    welcomeTitle: 'Bienvenue sur notre portail',
    welcomeMessage: 'Souhaitez-vous découvrir les fonctionnalités principales ?',
  },
  guidedTours: {
    default: [
      {
        id: 'etape-1',
        title: '1/2 • Navigation',
        message: 'Utilisez le menu pour accéder aux modules.',
        targetSelector: 'nav',
      },
      {
        id: 'etape-2',
        title: '2/2 • Action principale',
        message: 'Vous êtes prêt à démarrer !',
        targetSelector: '#start-btn',
        isFinal: true,
      },
    ],
  },
});
```

---

## 9. Méthodes publiques du SDK

| Méthode | Rôle |
|---|---|
| `initNeo(config)` / `NeoCompanion.init(config)` | Initialise NÉO (monte le widget Shadow DOM + observateur DOM). |
| `createNeo(config)` | Crée une instance indépendante `NeoSDK`. |
| `destroyNeo()` / `neo.destroy()` | Désinstalle proprement les écouteurs DOM, timers et le Shadow DOM. |
| `neo.configure(patch)` | Met à jour à chaud la configuration (langue, couleurs, règles, parcours, etc.). |
| `neo.emit(customEvent)` | Envoie un événement standard ou personnalisé au moteur. |
| `neo.registerRule(rule)` | Ajoute une règle d’assistance sans modifier le SDK. |
| `neo.registerTour(tourId, steps)` | Enregistre un parcours guidé personnalisé. |
| `neo.startTour(tourId?, stepIndex?)` | Démarre un parcours guidé interactif. |
| `neo.nextStep()` / `neo.prevStep()` / `neo.quitTour()` | Pilote la navigation d’un parcours guidé. |
| `neo.requestHelp(context?, targetSelector?)` | Ouvre une aide contextuelle sur demande. |
| `neo.setMode(mode)` | Change le mode (`proactif`, `discret`, `manuel`, `silencieux`, `desactive`). |
| `neo.setEmotion(emotion)` | Force une expression émotionnelle de la mascotte. |
| `neo.openSettings()` / `neo.closeSettings()` | Ouvre ou ferme le panneau de paramètres isolé. |
| `neo.getState()` / `neo.subscribe(cb)` | Lit l’état courant ou s’abonne aux changements réactifs. |

---

## 10. Procédure d’intégration le soir du sujet national (Nuit de l’Info 2026)

1. Exécutez `npm run build:sdk` dans ce dépôt pour produire `dist-sdk/neo-sdk.iife.js` et `dist-sdk/neo-sdk.es.js` (ou copiez `src/sdk/` dans l’application nationale).
2. Choisissez le mode d’intégration adapté à l’équipe nationale (script `<script src="neo-sdk.iife.js">`, Web Component `<neo-companion>`, ou `<NeoUniversalProvider>` en React/Next.js).
3. Déclarez la configuration du sujet officiel : `topic`, `colors`, `pages`, `rules` et `guidedTours`.
4. Émettez des événements métier via `neo.emit({ type: '...', context: '...', targetSelector: '...' })` aux moments clés (erreurs, réussites, étapes).
5. Vérifiez l’absence de données sensibles dans les événements et déployez l’ensemble en hébergement statique (Vercel, GitHub Pages, Netlify).

---

## 11. Exemples indépendants fournis

- [examples/vanilla-html/index.html](./examples/vanilla-html/index.html) : portail HTML/CSS/JS classique (**ÉcoCité**, zéro React) utilisant `dist-sdk/neo-sdk.iife.js`.
- [examples/react-standalone/CampusMedApp.tsx](./examples/react-standalone/CampusMedApp.tsx) : application React indépendante (**CampusMed**) utilisant `NeoUniversalProvider` et `useNeoSDK`.
