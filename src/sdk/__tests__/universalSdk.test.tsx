import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createNeo, destroyNeo, NeoSDK } from '../index';
import { CampusMedApp } from '../../../examples/react-standalone/CampusMedApp';

describe('SDK Universel NÉO — Tests d’indépendance', () => {
  beforeEach(() => {
    window.localStorage.clear();
    destroyNeo();
    document.body.innerHTML = '';
    window.HTMLElement.prototype.scrollIntoView = () => {};
  });

  it('Fonctionne de manière autonome avec configuration externe, règles et langues', () => {
    const events: string[] = [];
    const neo = createNeo({
      name: 'NÉO Test',
      lang: 'en',
      topic: 'Independent Portal',
      storageNamespace: 'unit-sdk-test',
      autoObserveDom: false,
      welcomeOnFirstVisit: true,
      onEvent: (evt) => events.push(evt.type),
      guidedTours: {
        default: [
          { id: 's1', title: 'Step 1', message: 'Welcome aboard' },
          { id: 's2', title: 'Step 2', message: 'All done', isFinal: true },
        ],
      },
    });

    // Langue anglaise configurée depuis l'extérieur
    expect(neo.getState().guidance?.title).toContain('Welcome with NÉO Test');

    // Enregistrement dynamique d'une règle personnalisée sans modifier le SDK
    neo.registerRule({
      id: 'custom-carbon',
      match: { eventType: 'carbon:error', context: 'flight' },
      title: 'Carbon Hint',
      hints: ['Think about distance.', 'Short flights have higher per-km impact.'],
      severity: 'high',
      emotion: 'reflexion',
    });

    neo.emit({ type: 'carbon:error', context: 'flight' });
    expect(neo.getState().emotion).toBe('reflexion');
    expect(neo.getState().guidance?.message).toBe('Think about distance.');

    // 2e tentative -> 2e indice progressif
    neo.emit({ type: 'carbon:error', context: 'flight' });
    expect(neo.getState().guidance?.message).toBe('Short flights have higher per-km impact.');

    // Mode silencieux respecté
    neo.setMode('silencieux');
    expect(neo.getState().emotion).toBe('silence');
    expect(neo.getState().guidance).toBeNull();

    neo.emit({ type: 'carbon:error', context: 'flight' });
    expect(neo.getState().guidance).toBeNull();

    // Désinstallation propre
    neo.destroy();
    expect(document.querySelector('[data-neo-sdk-host]')).toBeNull();
    expect(events.length).toBeGreaterThan(0);
  });

  it('Observe automatiquement les champs requis/invalides du DOM sans jamais lire les mots de passe', () => {
    document.body.innerHTML = `
      <form id="host-form">
        <label for="host-zip">Code postal</label>
        <input id="host-zip" type="text" required pattern="[0-9]{5}" data-neo-hints="5 chiffres requis|Ex: 62000" />
        <label for="host-pass">Mot de passe secret</label>
        <input id="host-pass" type="password" required minlength="8" />
        <button type="submit">Envoyer</button>
      </form>
    `;

    const spyLog = vi.fn();
    const neo = new NeoSDK({
      storageNamespace: 'dom-observer-test',
      autoObserveDom: true,
      welcomeOnFirstVisit: false,
      onEvent: spyLog,
    });

    const zip = document.getElementById('host-zip') as HTMLInputElement;
    zip.value = 'abc';
    fireEvent.invalid(zip);

    expect(neo.getState().guidance?.message).toBe('5 chiffres requis');

    // Vérifie la confidentialité : un mot de passe invalide ne doit JAMAIS exposer sa valeur
    const pass = document.getElementById('host-pass') as HTMLInputElement;
    pass.value = 'MonMotDePasseUltraSecret123';
    fireEvent.blur(pass);

    const serializedState = JSON.stringify(neo.getState());
    expect(serializedState).not.toContain('MonMotDePasseUltraSecret123');

    neo.destroy();
  });

  it('Monte et démonte proprement le Web Component <neo-companion>', () => {
    const el = document.createElement('neo-companion');
    el.setAttribute('name', 'NÉO WebComp');
    el.setAttribute('theme', 'light');
    el.setAttribute('auto-observe', 'false');
    document.body.appendChild(el);

    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot?.textContent).toContain('NÉO WebComp');

    el.setAttribute('mode', 'desactive');
    expect(el.shadowRoot?.textContent).toContain('Réafficher NÉO WebComp');

    el.remove();
    expect(el.shadowRoot?.childNodes.length).toBe(0);
  });

  it('Fonctionne dans une application React indépendante (CampusMedApp)', async () => {
    render(<CampusMedApp />);

    expect(screen.getByText(/CampusMed — Portail Santé Étudiant/i)).toBeInTheDocument();

    // Soumission avec identifiant invalide -> NÉO passe en erreur et affiche le Shadow DOM
    const idInput = screen.getByLabelText(/Numéro étudiant/i);
    fireEvent.change(idInput, { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirmer le rendez-vous/i }));

    await waitFor(() => {
      const host = document.querySelector('[data-neo-sdk-host]');
      expect(host?.shadowRoot?.textContent).toContain('uniquement de chiffres');
    });

    // Correction -> succès
    fireEvent.change(idInput, { target: { value: '20261234' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirmer le rendez-vous/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Rendez-vous enregistré');

    // Démarre le parcours guidé CampusMed
    fireEvent.click(screen.getByRole('button', { name: /Parcours CampusMed/i }));
    await waitFor(() => {
      const host = document.querySelector('[data-neo-sdk-host]');
      expect(host?.shadowRoot?.textContent).toContain('1/2 • Identifiant étudiant');
    });
  });
});
