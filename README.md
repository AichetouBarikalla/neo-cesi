# NÉO — Le compagnon qui vous comprend

> **Nuit de l'Info 2026 — Défi CESI Arras**  
> Mascotte d'interface intelligente, contextuelle, adaptative et accessible (WCAG 2.2 AA).

## Présentation

**NÉO** n'est ni un chatbot traditionnel ni un élément décoratif figé. C'est un véritable compagnon d'interface 100 % frontend capable d'observer les interactions réelles de l'utilisateur, de comprendre son contexte (navigation, erreurs de saisie, hésitations, réussites, progression) et d'intervenir uniquement lorsque son assistance est utile — tout en laissant un **contrôle total** à l'utilisateur.

## Fonctionnalités clés

- **Mascotte SVG originale et expressive** : 9 états émotionnels (`accueil`, `repos`, `reflexion`, `assistance`, `erreur`, `reussite`, `attente`, `sommeil`, `silence`), respiration, clignement naturel, flottement et transitions fluides via Framer Motion.
- **Moteur contextuel événementiel** (`src/engine/contextEngine.ts`) : accueil de première visite, détection d'inactivité sans répétition abusive, indices progressifs sur erreurs répétées, célébration des réussites, suivi de progression et aide sur demande (`Alt + N` ou clic).
- **Assistance adaptative locale** (`src/engine/adaptiveEngine.ts`) : ajuste automatiquement la fréquence et le niveau de détail selon les refus et demandes d'aide, sans IA externe et sans modifier le mode explicite de l'utilisateur.
- **Contrôle total** : 5 modes (`proactif`, `discret`, `manuel`, `silencieux`, `desactive`), déplacement libre (glisser-déposer + ancrages), redimensionnement, sons discrets Web Audio API, lecture vocale Web Speech API (`fr-FR`), réduction des animations, thèmes clair/sombre et persistance `localStorage`.
- **Laboratoire interactif & Tableau de bord réel** : 4 scénarios fonctionnels (formulaire intelligent, mini-quiz, parcours guidé, zone de blocage) et métriques calculées uniquement à partir des interactions réelles de session.

## Installation et lancement local

### Prérequis

- Node.js 20+ (testé avec Node 24)
- npm 10+

### Commandes

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement
npm run dev

# Exécuter les tests automatisés (Vitest + Testing Library)
npm test

# Compiler pour la production
npm run build

# Prévisualiser le build de production
npm run preview
```

## Déploiement sur hébergement statique

Le projet est 100 % frontend (aucun serveur, aucune base de données, aucune clé API).  
Après `npm run build`, le dossier `dist/` peut être déployé directement sur :

- **GitHub Pages**
- **Vercel / Netlify / Cloudflare Pages**
- Tout serveur HTTP statique (Nginx, Apache, Caddy)

## Raccourcis clavier & accessibilité

- `Alt + N` : solliciter l'aide contextuelle de NÉO (ou réafficher la mascotte si elle est masquée).
- `Échap` : fermer immédiatement la bulle d'assistance ou le panneau de paramètres.
- Navigation complète au clavier (`Tab` / `Maj + Tab`), attributs ARIA (`aria-live`, `role="dialog"`, `role="progressbar"`), respect de `prefers-reduced-motion`.

## Documentation complémentaire

- [SPEC.md](./SPEC.md) — Spécifications fonctionnelles détaillées
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Architecture technique et flux d'événements
- [TASKS.md](./TASKS.md) — Plan d'implémentation et suivi des scénarios de test
- [INTEGRATION.md](./INTEGRATION.md) — Guide d'intégration au défi national
