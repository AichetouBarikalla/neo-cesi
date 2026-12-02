# ARCHITECTURE.md — Architecture technique de NÉO

## 1. Stack technique

- **React 19** + **TypeScript** (mode strict)
- **Vite 6** pour le bundling rapide et le build statique
- **Tailwind CSS v4** (`@tailwindcss/vite`) pour le système de design
- **Framer Motion** pour les animations fluides et le glisser-déposer
- **Lucide React** pour l'iconographie vectorielle
- **Vitest + Testing Library** pour les tests unitaires et d'intégration

## 2. Organisation modulaire

```text
src/
├── components/
│   ├── Dashboard/       # Tableau de bord des métriques réelles de session
│   ├── Guidance/        # Surbrillance non bloquante et flèche directionnelle
│   ├── Layout/          # Barre de navigation responsive et contrôles globaux
│   ├── Mascot/          # NeoAvatar (SVG animé) et NeoCompanionWidget (bulle + dock)
│   └── Settings/        # Panneau latéral de contrôle complet
├── data/
│   └── neoConfig.ts     # Configuration du défi national, presets, quiz, étapes
├── engine/
│   ├── adaptiveEngine.ts # Algorithme local d'adaptation de fréquence et détail
│   └── contextEngine.ts  # Moteur contextuel découplé et bus d'événements
├── hooks/
│   ├── useInactivity.ts      # Détection configurable de l'inactivité
│   ├── useNeoCompanion.tsx   # Provider React, persistance localStorage, raccourcis
│   └── useSpeechAndSound.ts  # Synthèse audio Web Audio API & Web Speech API
├── pages/
│   ├── HomeSection.tsx          # Section 1 : Accueil immersif
│   ├── LabSection.tsx           # Section 2 : Laboratoire interactif (4 scénarios)
│   ├── CustomizationSection.tsx # Section 3 : Studio de personnalisation
│   └── AboutSection.tsx         # Section 5 : À propos & intégration nationale
├── styles/
│   └── index.css        # Thèmes clair/sombre, glassmorphism, accessibilité motion
├── types/
│   └── neo.ts           # Contrats TypeScript stricts des événements et préférences
└── test/
    └── setup.ts         # Configuration Vitest / jsdom
```

## 3. Séparation des responsabilités

1. **Couche Moteur (`src/engine/`)** : écrite en TypeScript pur sans dépendance à React ni au DOM. Elle maintient l'état émotionnel, les compteurs de session, l'escalade d'erreurs et la décision d'intervention.
2. **Couche Liaison (`src/hooks/useNeoCompanion.tsx`)** : connecte le moteur au cycle de vie React, synchronise `localStorage`, applique les thèmes CSS et expose `emit(type, payload)`.
3. **Couche Présentation (`src/components/`, `src/pages/`)** : affiche l'avatar SVG, la bulle non bloquante et les démonstrateurs interactifs.
