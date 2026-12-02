# TASKS.md — Plan d'implémentation et vérification

## Tâches réalisées

- [x] Initialisation du projet React + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide Icons.
- [x] Définition des types stricts (`src/types/neo.ts`) et de la configuration extensible (`src/data/neoConfig.ts`).
- [x] Développement du moteur d'assistance adaptative locale (`src/engine/adaptiveEngine.ts`).
- [x] Développement du moteur contextuel événementiel (`src/engine/contextEngine.ts`).
- [x] Création de la mascotte SVG originale animée avec 9 états émotionnels (`src/components/Mascot/NeoAvatar.tsx`).
- [x] Création du compagnon flottant avec bulle, actions rapides et déplacement (`src/components/Mascot/NeoCompanionWidget.tsx`).
- [x] Implémentation du guidage visuel non bloquant (`src/components/Guidance/VisualGuidanceOverlay.tsx`).
- [x] Implémentation du panneau de paramètres complet (`src/components/Settings/SettingsDrawer.tsx`).
- [x] Réalisation des 5 sections applicatives (Accueil, Laboratoire, Personnalisation, Tableau de bord réel, À propos).
- [x] Rédaction des tests automatisés couvrant les 14 scénarios obligatoires.
- [x] Rédaction de la documentation (`README.md`, `SPEC.md`, `ARCHITECTURE.md`, `INTEGRATION.md`).

## Matrice des 14 tests obligatoires

1. Première visite de l'utilisateur → vérifié (test unitaire + intégration).
2. Validation correcte d'un formulaire → vérifié.
3. Saisie incorrecte → vérifié.
4. Erreurs répétées (escalade des indices) → vérifié.
5. Réussite d'une activité → vérifié.
6. Demande manuelle d'assistance → vérifié.
7. Refus d'une proposition d'aide (baisse de fréquence) → vérifié.
8. Activation du mode silencieux → vérifié.
9. Désactivation et réactivation de la mascotte → vérifié.
10. Conservation des paramètres après rechargement (`localStorage`) → vérifié.
11. Affichage mobile sans débordement horizontal → vérifié.
12. Navigation au clavier (`Alt + N`, `Échap`, `Tab`) → vérifié.
13. Réduction des animations (`reducedMotion` / `prefers-reduced-motion`) → vérifié.
14. Intégration du moteur contextuel dans un autre composant → vérifié.
