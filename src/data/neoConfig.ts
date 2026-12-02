import type {
  AssistanceStyle,
  MascotColors,
  NationalChallengeConfig,
  NeoPreferences,
} from '../types/neo';

export const STORAGE_PREFS_KEY = 'neo_compagnon_preferences_v1';
export const STORAGE_ADAPTIVE_KEY = 'neo_compagnon_adaptive_v1';

export const COLOR_PRESETS: Array<{ id: string; label: string; colors: MascotColors }> = [
  {
    id: 'nebula',
    label: 'Nébuleuse (Défaut)',
    colors: {
      presetId: 'nebula',
      primary: '#7C3AED',
      secondary: '#0B1026',
      accent: '#2DD4BF',
    },
  },
  {
    id: 'aurora',
    label: 'Aurore Boréale',
    colors: {
      presetId: 'aurora',
      primary: '#06B6D4',
      secondary: '#0F172A',
      accent: '#34D399',
    },
  },
  {
    id: 'solar',
    label: 'Éclat Solaire',
    colors: {
      presetId: 'solar',
      primary: '#6366F1',
      secondary: '#1E1B4B',
      accent: '#F59E0B',
    },
  },
  {
    id: 'coral',
    label: 'Corail Électrique',
    colors: {
      presetId: 'coral',
      primary: '#EC4899',
      secondary: '#1E1035',
      accent: '#38BDF8',
    },
  },
];

export const DEFAULT_PREFERENCES: NeoPreferences = {
  name: 'NÉO',
  mode: 'proactif',
  style: 'bienveillant',
  size: 'normale',
  position: 'bottom-right',
  dragOffset: { x: 0, y: 0 },
  colors: COLOR_PRESETS[0].colors,
  soundEnabled: false,
  voiceEnabled: false,
  reducedMotion: false,
  theme: 'dark',
  inactivityDelayMs: 12000,
  hasVisitedBefore: false,
};

export const NATIONAL_CHALLENGE_CONFIG: NationalChallengeConfig = {
  appName: 'NÉO — Le compagnon qui vous comprend',
  challengeSubtitle: "Défi CESI Arras • Nuit de l'Info 2026",
  defaultMascotName: 'NÉO',
  sectionDescriptions: {
    accueil: {
      title: 'Accueil immersif',
      summary:
        "Découvrez la vision d'un compagnon d'interface discret, contextuel et non intrusif.",
      nextHint:
        'Explorez le Laboratoire interactif pour observer mes réactions face à vos actions réelles.',
      targetSelector: '[data-neo-target="hero-discover-btn"]',
    },
    laboratoire: {
      title: 'Laboratoire interactif',
      summary:
        "Testez le formulaire intelligent, le mini-quiz, le parcours guidé et la détection d'hésitation.",
      nextHint:
        "Essayez de saisir un e-mail incomplet ou répondez au quiz pour observer l'aide progressive.",
      targetSelector: '[data-neo-target="lab-form-email"]',
    },
    personnalisation: {
      title: 'Studio de personnalisation',
      summary:
        "Ajustez mon nom, mes couleurs, ma taille, ma position et mon niveau d'intervention en temps réel.",
      nextHint:
        'Testez le mode discret ou silencieux : vos préférences sont enregistrées et toujours respectées.',
      targetSelector: '[data-neo-target="custom-name-input"]',
    },
    'tableau-de-bord': {
      title: 'Tableau de bord de session',
      summary:
        'Consultez les statistiques réelles calculées à partir de vos interactions et du moteur adaptatif.',
      nextHint:
        "Complétez des activités dans le laboratoire pour voir votre progression évoluer ici sans données fictives.",
      targetSelector: '[data-neo-target="dashboard-metrics"]',
    },
    'a-propos': {
      title: 'À propos & Architecture',
      summary:
        "Comprenez l'architecture modulaire, l'accessibilité WCAG 2.2 AA et l'intégration au défi national.",
      nextHint:
        'Consultez le bus événementiel pour intégrer le compagnon dans toute autre application React.',
      targetSelector: '[data-neo-target="about-integration"]',
    },
  },
};

export interface TourStep {
  title: string;
  message: string;
  targetSelector: string;
  section: 'accueil' | 'laboratoire' | 'personnalisation' | 'tableau-de-bord' | 'a-propos';
}

export const GUIDED_TOUR_STEPS: TourStep[] = [
  {
    title: '1/4 • Votre compagnon contextuel',
    message:
      "Je m'adapte à ce que vous faites sans jamais bloquer votre écran. Vous pouvez me déplacer, me réduire ou me mettre en silence à tout moment.",
    targetSelector: '[data-neo-target="hero-mascot-stage"]',
    section: 'accueil',
  },
  {
    title: '2/4 • Le Laboratoire en conditions réelles',
    message:
      'Ici, je détecte les erreurs de saisie, les hésitations et vos réussites. Chaque indice devient plus précis si vous bloquez plusieurs fois.',
    targetSelector: '[data-neo-target="lab-tabs"]',
    section: 'laboratoire',
  },
  {
    title: '3/4 • Contrôle total & Personnalisation',
    message:
      'Choisissez mon mode (Proactif, Discret, Manuel, Silencieux ou Désactivé), mes couleurs et mes options d’accessibilité.',
    targetSelector: '[data-neo-target="custom-mode-panel"]',
    section: 'personnalisation',
  },
  {
    title: '4/4 • Transparence totale dans le Tableau de bord',
    message:
      'Toutes les métriques affichées ici reflètent uniquement vos interactions réelles de session, ainsi que mon adaptation locale.',
    targetSelector: '[data-neo-target="dashboard-metrics"]',
    section: 'tableau-de-bord',
  },
];

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  hints: [string, string, string];
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q-ergonomie',
    question:
      "Quelle règle fondamentale distingue un compagnon d'interface utile d'un assistant intrusif ?",
    options: [
      'Afficher une fenêtre modale bloquante à chaque clic',
      'Intervenir uniquement lorsque le contexte le justifie et laisser le contrôle à l’utilisateur',
      'Répéter le même message toutes les 3 secondes en cas d’inactivité',
      'Modifier automatiquement les préférences sans prévenir',
    ],
    correctIndex: 1,
    hints: [
      "Pensez à l'autonomie de l'utilisateur et à la fluidité de sa navigation.",
      "Un bon compagnon observe d'abord le contexte et respecte toujours les choix explicites.",
      'La réponse juste évoque une intervention contextuelle et le contrôle laissé à l’utilisateur.',
    ],
    explanation:
      "Exact ! L'assistance doit rester contextuelle, non bloquante et entièrement pilotable par l'utilisateur.",
  },
  {
    id: 'q-accessibilite',
    question:
      "Selon les bonnes pratiques WCAG 2.2 AA, comment gérer les animations d'une mascotte ?",
    options: [
      'Imposer des clignotements rapides pour attirer le regard',
      'Ignorer la navigation clavier sur les contrôles de la mascotte',
      'Respecter prefers-reduced-motion et proposer une option pour réduire les animations',
      'Lancer une lecture vocale automatique dès le chargement de la page',
    ],
    correctIndex: 2,
    hints: [
      'Intéressez-vous aux personnes sensibles aux mouvements ou utilisant des technologies d’assistance.',
      'Le CSS et les préférences système proposent une media query dédiée à la réduction des animations.',
      'Il s’agit de respecter prefers-reduced-motion et d’offrir une désactivation manuelle.',
    ],
    explanation:
      'Parfait ! Respecter prefers-reduced-motion et éviter tout son ou mouvement imposé est essentiel.',
  },
  {
    id: 'q-adaptatif',
    question:
      "Si un utilisateur refuse plusieurs propositions d'aide d'affilée, comment le moteur adaptatif doit-il réagir ?",
    options: [
      'Diminuer la fréquence de ses interventions spontanées localement',
      'Augmenter la taille de la bulle de dialogue pour être plus visible',
      'Bloquer le formulaire jusqu’à acceptation de l’aide',
      'Envoyer les données personnelles vers un serveur publicitaire',
    ],
    correctIndex: 0,
    hints: [
      'Un compagnon respectueux sait se faire plus discret quand on décline son aide.',
      'L’adaptation se fait localement sur la fréquence, sans jamais forcer l’utilisateur.',
      'La bonne pratique consiste à réduire automatiquement la fréquence des interventions spontanées.',
    ],
    explanation:
      "Bravo ! C'est exactement le principe du moteur adaptatif local de NÉO.",
  },
];

export const MISSION_STEPS = [
  {
    id: 'step-1',
    title: 'Définir la cible du compagnon',
    description: 'Sélectionnez le profil d’accompagnement adapté au contexte du projet.',
    choices: ['Accessibilité & inclusion', 'Parcours étudiant & orientation', 'Service public numérique'],
    hint: 'Choisissez l’un des trois domaines ci-dessus pour calibrer les scénarios.',
  },
  {
    id: 'step-2',
    title: 'Choisir le seuil de discrétion',
    description: 'Déterminez à quel moment NÉO doit proposer un indice en cas d’hésitation.',
    choices: ['Rapide (8 secondes)', 'Équilibré (15 secondes)', 'Ultra-discret (sur erreur uniquement)'],
    hint: 'Un seuil équilibré évite de couper la réflexion tout en restant réactif.',
  },
  {
    id: 'step-3',
    title: 'Valider le déploiement statique',
    description: 'Confirmez la configuration 100 % frontend sans dépendance serveur.',
    choices: ['Générer la configuration locale'],
    hint: 'Cliquez sur le bouton de validation pour finaliser ce parcours guidé.',
  },
];

export function formatByStyle(
  style: AssistanceStyle,
  variants: {
    bienveillant: string;
    concis: string;
    technique: string;
    ludique: string;
  },
): string {
  return variants[style] ?? variants.bienveillant;
}
