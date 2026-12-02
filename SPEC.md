# SPEC.md — Spécifications fonctionnelles de NÉO

## 1. Identité & direction artistique

- **Nom par défaut** : `NÉO` (modifiable par l'utilisateur en temps réel).
- **Palette** : bleu nuit (`#070B1A`, `#0B1026`), violet électrique (`#7C3AED`), turquoise (`#06B6D4`, `#2DD4BF`), blanc (`#F8FAFC`).
- **Thèmes** : mode sombre (défaut) et mode clair à haut contraste.
- **Responsive** : ordinateur, tablette et smartphone sans débordement horizontal.

## 2. États émotionnels de la mascotte

| État | Comportement visuel | Déclencheur principal |
|---|---|---|
| `accueil` | Sourire large, petite main qui salue | Première visite, visite guidée |
| `repos` | Respiration douce, clignement naturel | Navigation normale |
| `reflexion` | Regard concentré, bulles de réflexion | Erreurs répétées au quiz |
| `assistance` | Regard orienté, main tendue | Aide sur demande, navigation en mode proactif |
| `erreur` | Expression empathique, teinte ambre | Erreur détectée dans un formulaire ou quiz |
| `reussite` | Yeux rieurs, étincelles animées | Formulaire validé, activité terminée |
| `attente` | Expression patiente et discrète | Détection d'inactivité |
| `sommeil` | Yeux fermés, halo réduit, animation `Zzz` | Inactivité prolongée après notification |
| `silence` | Visière sobre, aucune animation intrusive | Mode silencieux activé |

## 3. Modes d'intervention

1. **Proactif** : accueil, navigation contextuelle, détection d'inactivité, erreurs et réussites.
2. **Discret** : uniquement les erreurs réelles et réussites majeures.
3. **Manuel** : aucune intervention spontanée ; répond uniquement au clic ou à `Alt + N`.
4. **Silencieux** : visible à l'écran mais n'émet aucune intervention spontanée.
5. **Désactivé** : masque totalement la mascotte ; réaffichable depuis l'en-tête ou les paramètres.

## 4. Assistance adaptative locale

- **Refus répétés** : chaque refus explicite réduit le multiplicateur de fréquence (`frequencyMultiplier` jusqu'à `0.25`) et augmente le cooldown entre interventions spontanées (jusqu'à `60 s`). Après 2 refus consécutifs, les notifications de navigation et d'inactivité sont suspendues.
- **Demandes régulières d'aide** : augmente le niveau de détail (`detailLevel` jusqu'à `3`) et la réactivité dans les strictes limites du mode sélectionné.
- **Intégrité** : les préférences explicites de l'utilisateur ne sont jamais modifiées automatiquement.

## 5. Accessibilité (WCAG 2.2 AA)

- Navigation intégrale au clavier et liens d'évitement.
- Contrastes vérifiés en thèmes clair et sombre.
- Aucun son automatique intrusif (`soundEnabled: false` par défaut).
- Lecture vocale facultative via `window.speechSynthesis` (`fr-FR`).
- Prise en compte automatique de `prefers-reduced-motion` + option manuelle dédiée.
