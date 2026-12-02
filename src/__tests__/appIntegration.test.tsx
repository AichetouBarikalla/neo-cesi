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
  });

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
});
