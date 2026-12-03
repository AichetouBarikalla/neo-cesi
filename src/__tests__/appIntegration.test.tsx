import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import { STORAGE_PREFS_KEY } from '../data/neoConfig';
import { NeoProvider, useNeoCompanion } from '../hooks/useNeoCompanion';

describe('Intégration complète NÉO', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
  });

  it('9, 10, 12, 13. Désactivation/réactivation, persistance localStorage, clavier et réduction des animations', async () => {
    const { unmount } = render(<App />);

    // Vérifie le titre principal en français
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Une interface qui vous comprend.',
    );

    // Raccourci clavier Alt+N déclenche l'aide
    fireEvent.keyDown(window, { key: 'n', altKey: true });
    expect(screen.getByText(/Aide • Accueil immersif/i)).toBeInTheDocument();

    // Échap ferme la bulle
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByText(/Aide • Accueil immersif/i)).not.toBeInTheDocument();
    });

    // Ouvre les paramètres, active réduction des animations et mode désactivé
    fireEvent.click(screen.getByRole('button', { name: /Ouvrir les paramètres/i }));
    fireEvent.click(screen.getByRole('switch', { name: /Réduire les animations/i }));
    expect(document.documentElement.classList.contains('neo-reduced-motion')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Mode désactivé/i }));
    expect(screen.getByText(/La mascotte est masquée/i)).toBeInTheDocument();

    // Ferme le tiroir et vérifie le bouton Réafficher dans la barre de navigation
    fireEvent.click(screen.getByRole('button', { name: /Fermer les paramètres/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Réafficher/i })).toBeInTheDocument();

    // Simule un rechargement : les préférences persistent via localStorage
    unmount();
    const savedRaw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    expect(savedRaw).not.toBeNull();
    expect(JSON.parse(savedRaw!).mode).toBe('desactive');
    expect(JSON.parse(savedRaw!).reducedMotion).toBe(true);

    render(<App />);
    const réafficherBtn = screen.getByRole('button', { name: /Réafficher/i });
    fireEvent.click(réafficherBtn);
    expect(screen.queryByRole('button', { name: /Réafficher NÉO/i })).not.toBeInTheDocument();
  }, 15000);

  it('2 & 3. Valide le formulaire du laboratoire avec erreur puis réussite', () => {
    window.localStorage.setItem(
      STORAGE_PREFS_KEY,
      JSON.stringify({ hasVisitedBefore: true, mode: 'proactif' }),
    );
    render(<App />);

    const emailInput = screen.getByLabelText(/Adresse e-mail/i);
    fireEvent.change(emailInput, { target: { value: 'invalide.fr' } });
    fireEvent.blur(emailInput);

    expect(screen.getByRole('alert')).toHaveTextContent('@');

    // Vérifie que Code d'équipe a bien été supprimé
    expect(screen.queryByLabelText(/Code d’équipe/i)).not.toBeInTheDocument();

    // Vérifie le bouton œil du mot de passe et de sa confirmation (masqués par défaut, puis visibles, puis masqués)
    const passwordInput = screen.getByLabelText(/Mot de passe \(8\+ car\.\)/i);
    const confirmInput = screen.getByLabelText(/^Confirmer le mot de passe$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(confirmInput).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: /Afficher le mot de passe/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: /Masquer le mot de passe/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: /Afficher la confirmation du mot de passe/i }));
    expect(confirmInput).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: /Masquer la confirmation du mot de passe/i }));
    expect(confirmInput).toHaveAttribute('type', 'password');

    // Vérifie la validation du mot de passe (8+ car. et caractère spécial obligatoires)
    fireEvent.change(screen.getByLabelText(/Nom complet/i), { target: { value: 'Camille Martin' } });
    fireEvent.change(emailInput, { target: { value: 'camille@cesi.fr' } });
    fireEvent.change(passwordInput, { target: { value: 'abcdefgh' } });
    fireEvent.change(confirmInput, { target: { value: 'abcdefgh' } });
    fireEvent.click(screen.getByRole('button', { name: /Valider l’inscription/i }));
    expect(screen.getByText(/au moins un caractère spécial/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Formulaire validé ! L’activité est comptabilisée/i),
    ).not.toBeInTheDocument();

    // Vérifie la détection d'erreur si les deux mots de passe diffèrent
    fireEvent.change(passwordInput, { target: { value: 'Neo@Cesi2026' } });
    fireEvent.change(confirmInput, { target: { value: 'Autre@Pass26' } });
    fireEvent.blur(confirmInput);
    expect(screen.getByText(/Les deux mots de passe ne sont pas identiques/i)).toBeInTheDocument();

    // Remplit avec des données valides et soumet
    fireEvent.click(screen.getByRole('button', { name: /Remplir avec des données valides/i }));
    fireEvent.click(screen.getByRole('button', { name: /Valider l’inscription/i }));

    expect(screen.getByText(/Formulaire validé ! L’activité est comptabilisée/i)).toBeInTheDocument();
  });

  it('14. Permet l’intégration du moteur contextuel dans un autre composant autonome', () => {
    function ComposantNationalExterne() {
      const { emit, engineState } = useNeoCompanion();
      return (
        <div>
          <button
            type="button"
            onClick={() =>
              emit('task:completed', {
                taskId: 'defi-national-1',
                title: 'Module externe validé',
              })
            }
          >
            Valider module externe
          </button>
          <span data-testid="ext-emotion">{engineState.emotion}</span>
          <span data-testid="ext-msg">{engineState.guidance?.message ?? ''}</span>
        </div>
      );
    }

    render(
      <NeoProvider>
        <ComposantNationalExterne />
      </NeoProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Valider module externe/i }));
    expect(screen.getByTestId('ext-emotion')).toHaveTextContent('reussite');
    expect(screen.getByTestId('ext-msg')).toHaveTextContent('Module externe validé');
  });

  it('Visite guidée interactive en 6 étapes avec Suivant, Précédent, Quitter et Relancer', async () => {
    window.localStorage.setItem(
      STORAGE_PREFS_KEY,
      JSON.stringify({ hasVisitedBefore: true, mode: 'proactif' }),
    );
    window.HTMLElement.prototype.scrollIntoView = () => {};
    render(<App />);

    fireEvent.click(screen.getByRole('tab', { name: /3\. Visite guidée/i }));
    fireEvent.click(screen.getByRole('button', { name: /Démarrer la visite guidée/i }));

    const tourOpts = { timeout: 5000 };
    expect(await screen.findByText(/1\/6 • Accueil/i, {}, tourOpts)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Suivant$/i })[0]);
    expect(
      await screen.findByText(/2\/6 • Laboratoire interactif/i, {}, tourOpts),
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Suivant$/i })[0]);
    expect(await screen.findByText(/3\/6 • Personnalisation/i, {}, tourOpts)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Précédent$/i })[0]);
    expect(
      await screen.findByText(/2\/6 • Laboratoire interactif/i, {}, tourOpts),
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Suivant$/i })[0]);
    expect(await screen.findByText(/3\/6 • Personnalisation/i, {}, tourOpts)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^Suivant$/i })[0]);
    expect(await screen.findByText(/4\/6 • Tableau de bord/i, {}, tourOpts)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Suivant$/i })[0]);
    expect(
      await screen.findByText(/5\/6 • Paramètres & Contrôle/i, {}, tourOpts),
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Suivant$/i })[0]);
    expect(await screen.findByText(/6\/6 • Félicitations !/i, {}, tourOpts)).toBeInTheDocument();

    // Relancer la visite à tout moment
    fireEvent.click(screen.getByRole('button', { name: /^Relancer$/i }));
    expect(await screen.findByText(/1\/6 • Accueil/i, {}, tourOpts)).toBeInTheDocument();

    // Quitter la visite
    fireEvent.click(screen.getAllByRole('button', { name: /Quitter la visite/i })[0]);
    await waitFor(
      () => {
        expect(
          screen.queryByRole('progressbar', { name: /Progression de la visite guidée/i }),
        ).not.toBeInTheDocument();
      },
      { timeout: 5000 },
    );
  }, 30000);

  it('Le laboratoire contient uniquement 3 activités et atteint 100 % après leur complétion', () => {
    window.localStorage.setItem(
      STORAGE_PREFS_KEY,
      JSON.stringify({ hasVisitedBefore: true, mode: 'proactif' }),
    );
    window.HTMLElement.prototype.scrollIntoView = () => {};
    render(<App />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(screen.getByRole('tab', { name: /1\. Formulaire intelligent/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /2\. Mini-quiz réactif/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /3\. Visite guidée/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Zone de blocage/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Verrous couplés/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Déclencheurs rapides pour le jury/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Complétez les 3 scénarios pour atteindre 100 %/i)).toBeInTheDocument();

    // 1. Compléter le formulaire
    fireEvent.click(screen.getByRole('button', { name: /Remplir avec des données valides/i }));
    fireEvent.click(screen.getByRole('button', { name: /Valider l’inscription/i }));

    // 2. Compléter les 3 questions du mini-quiz
    fireEvent.click(screen.getByRole('tab', { name: /2\. Mini-quiz réactif/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Intervenir uniquement lorsque le contexte le justifie/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Question suivante/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Respecter prefers-reduced-motion/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Question suivante/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Diminuer la fréquence de ses interventions spontanées/i }),
    );

    // 3. Compléter la visite guidée (6 étapes -> Terminer)
    fireEvent.click(screen.getByRole('tab', { name: /3\. Visite guidée/i }));
    fireEvent.click(screen.getByRole('button', { name: /Démarrer la visite guidée/i }));
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getAllByRole('button', { name: /^Suivant$/i })[0]);
    }
    fireEvent.click(screen.getAllByRole('button', { name: /^Terminer$/i })[0]);

    // Vérifie 3 / 3 activités et 100 % sur le Tableau de bord
    expect(screen.getByText('3 / 3')).toBeInTheDocument();
    expect(screen.getAllByText('100 %').length).toBeGreaterThanOrEqual(1);
  }, 15000);
});
