import type { NeoLanguage, NeoMessagesDictionary } from '../types';

export const FR_MESSAGES: NeoMessagesDictionary = {
  welcomeTitle: 'Bienvenue avec {name}',
  welcomeMessage:
    'Bonjour ! Je suis {name}, votre compagnon numérique. Souhaitez-vous une visite guidée ou explorer librement ?',
  welcomeAction: 'Découvrir',
  welcomeDismiss: 'Plus tard',
  idleTitle: 'Besoin d’un coup de pouce ?',
  idleMessage: 'Je peux vous orienter sur cette étape si vous hésitez.',
  idleAction: 'Voir l’élément',
  idleDismiss: 'Non merci',
  helpTitle: 'Assistance contextuelle',
  helpFallback:
    'Je reste à vos côtés : interagissez avec la page ou sollicitez-moi dès qu’un champ ou une étape vous pose question.',
  requiredFieldHint: 'Le champ « {field} » est obligatoire pour continuer.',
  invalidFieldHint: 'Vérifiez le format saisi dans « {field} ».',
  successTitle: 'Bien joué !',
  successMessage: 'Action validée avec succès.',
  tourNext: 'Suivant',
  tourPrev: 'Précédent',
  tourQuit: 'Quitter la visite',
  tourRestart: 'Relancer',
  tourFinish: 'Terminer',
  tourProgressLabel: 'Progression',
  settingsTitle: 'Paramètres de {name}',
  closeLabel: 'Fermer',
  reShowLabel: 'Réafficher {name}',
};

export const EN_MESSAGES: NeoMessagesDictionary = {
  welcomeTitle: 'Welcome with {name}',
  welcomeMessage:
    'Hello! I am {name}, your interface companion. Would you like a quick guided tour or explore freely?',
  welcomeAction: 'Start tour',
  welcomeDismiss: 'Later',
  idleTitle: 'Need a quick hint?',
  idleMessage: 'I can highlight the next useful element if you feel stuck.',
  idleAction: 'Highlight element',
  idleDismiss: 'No thanks',
  helpTitle: 'Contextual help',
  helpFallback:
    'I am here whenever you need guidance: interact with the page or ask me for help anytime.',
  requiredFieldHint: 'The "{field}" field is required to continue.',
  invalidFieldHint: 'Please check the format entered in "{field}".',
  successTitle: 'Well done!',
  successMessage: 'Action completed successfully.',
  tourNext: 'Next',
  tourPrev: 'Previous',
  tourQuit: 'Leave tour',
  tourRestart: 'Restart',
  tourFinish: 'Finish',
  tourProgressLabel: 'Progress',
  settingsTitle: '{name} Settings',
  closeLabel: 'Close',
  reShowLabel: 'Show {name}',
};

export function resolveMessages(
  lang: NeoLanguage = 'fr',
  overrides?: Partial<NeoMessagesDictionary>,
): NeoMessagesDictionary {
  const base = lang.toLowerCase().startsWith('en') ? EN_MESSAGES : FR_MESSAGES;
  return {
    ...base,
    ...(overrides ?? {}),
  };
}

export function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => vars[key] ?? '');
}
