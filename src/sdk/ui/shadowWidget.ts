import { NeoSpeechAndSound } from '../core/speechAndSound';
import type { UniversalNeoEngine } from '../core/universalEngine';
import type { NeoMode, NeoPosition, NeoSDKState, NeoSize } from '../types';
import { renderNeoMascotSvg } from './mascotSvg';
import {
  HOST_HIGHLIGHT_CSS,
  HOST_HIGHLIGHT_STYLE_ID,
  SHADOW_STYLES,
} from './shadowStyles';

const SIZE_MAP: Record<NeoSize, number> = {
  petite: 76,
  normale: 100,
  grande: 124,
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Interface visuelle autonome de NÉO encapsulée dans un Shadow DOM.
 * Aucun conflit CSS avec le site hôte (Tailwind, Bootstrap, CSS natif, etc.).
 */
export class NeoShadowWidget {
  private hostEl: HTMLElement;
  private shadow: ShadowRoot;
  private rootEl: HTMLDivElement;
  private arrowEl: HTMLDivElement;
  private settingsEl: HTMLDivElement;
  private engine: UniversalNeoEngine;
  private audio = new NeoSpeechAndSound();
  private unsubscribe: (() => void) | null = null;
  private highlightedEl: HTMLElement | null = null;
  private showQuickMenu = false;
  private showSettings = false;
  private lastGuidanceId: string | null = null;
  private dragOffset = { x: 0, y: 0 };
  private cleanupWindowListeners: Array<() => void> = [];

  constructor(engine: UniversalNeoEngine, mountTarget?: HTMLElement) {
    this.engine = engine;
    this.ensureHostHighlightStyle();

    if (mountTarget) {
      this.hostEl = mountTarget;
    } else {
      this.hostEl = document.createElement('div');
      this.hostEl.setAttribute('data-neo-sdk-host', 'true');
      document.body.appendChild(this.hostEl);
    }

    this.shadow = this.hostEl.shadowRoot ?? this.hostEl.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = SHADOW_STYLES;

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'neo-root';

    this.arrowEl = document.createElement('div');
    this.arrowEl.className = 'neo-arrow-overlay';
    this.arrowEl.setAttribute('aria-hidden', 'true');
    this.arrowEl.style.display = 'none';

    this.settingsEl = document.createElement('div');

    this.shadow.replaceChildren(styleEl, this.arrowEl, this.rootEl, this.settingsEl);

    const onResizeOrScroll = () => this.updateTargetHighlight(this.engine.getState());
    window.addEventListener('scroll', onResizeOrScroll, { passive: true });
    window.addEventListener('resize', onResizeOrScroll);
    this.cleanupWindowListeners.push(() => {
      window.removeEventListener('scroll', onResizeOrScroll);
      window.removeEventListener('resize', onResizeOrScroll);
    });

    this.unsubscribe = this.engine.subscribe((state) => this.render(state));
  }

  private ensureHostHighlightStyle(): void {
    if (typeof document === 'undefined') return;
    if (document.getElementById(HOST_HIGHLIGHT_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = HOST_HIGHLIGHT_STYLE_ID;
    style.textContent = HOST_HIGHLIGHT_CSS;
    document.head.appendChild(style);
  }

  public openSettings(): void {
    this.showSettings = true;
    this.render(this.engine.getState());
  }

  public closeSettings(): void {
    this.showSettings = false;
    this.render(this.engine.getState());
  }

  public destroy(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.audio.stopSpeech();
    this.clearTargetHighlight();
    this.cleanupWindowListeners.forEach((fn) => fn());
    this.cleanupWindowListeners = [];

    if (!this.hostEl.tagName.includes('-')) {
      this.hostEl.remove();
    } else {
      this.shadow.replaceChildren();
    }
  }

  private clearTargetHighlight(): void {
    if (this.highlightedEl) {
      this.highlightedEl.classList.remove('neo-sdk-target-highlight');
      this.highlightedEl = null;
    }
    this.arrowEl.style.display = 'none';
  }

  private updateTargetHighlight(state: NeoSDKState): void {
    const g = state.guidance;
    const mode = state.preferences.mode;
    if (!g || !g.targetSelector || mode === 'desactive' || mode === 'silencieux') {
      this.clearTargetHighlight();
      return;
    }

    const target = document.querySelector<HTMLElement>(g.targetSelector);
    if (!target) {
      this.clearTargetHighlight();
      return;
    }

    if (this.highlightedEl && this.highlightedEl !== target) {
      this.highlightedEl.classList.remove('neo-sdk-target-highlight');
    }
    this.highlightedEl = target;
    target.classList.add('neo-sdk-target-highlight');

    if (!g.showArrow) {
      this.arrowEl.style.display = 'none';
      return;
    }

    const box = target.getBoundingClientRect();
    const placeAbove = box.top > 72;
    const left = Math.min(Math.max(box.left + box.width / 2 - 18, 12), window.innerWidth - 48);
    const top = placeAbove ? box.top - 44 : box.bottom + 10;

    this.arrowEl.style.display = 'block';
    this.arrowEl.style.left = `${left}px`;
    this.arrowEl.style.top = `${top}px`;
    this.arrowEl.innerHTML = `
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" style="transform:${placeAbove ? 'none' : 'rotate(180deg)'}">
        <path d="M18 4V29M18 29L8 19M18 29L28 19" stroke="${escapeHtml(state.preferences.colors.accent)}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `;
  }

  private render(state: NeoSDKState): void {
    const prefs = state.preferences;
    const msgs = this.engine.getMessages();

    this.rootEl.setAttribute('data-pos', prefs.position);
    this.rootEl.setAttribute('data-theme', prefs.theme);
    this.rootEl.style.transform = `translate(${this.dragOffset.x}px, ${this.dragOffset.y}px)`;

    // Audio / Voix lors d'une nouvelle bulle
    if (state.guidance && state.guidance.id !== this.lastGuidanceId) {
      this.lastGuidanceId = state.guidance.id;
      this.audio.playTone(state.emotion, prefs.soundEnabled);
      this.audio.speak(
        `${state.guidance.title}. ${state.guidance.message}`,
        prefs.voiceEnabled,
        this.engine.getConfig().lang ?? 'fr',
      );
    } else if (!state.guidance) {
      this.lastGuidanceId = null;
    }

    this.updateTargetHighlight(state);
    window.setTimeout(() => this.updateTargetHighlight(this.engine.getState()), 260);

    if (prefs.mode === 'desactive') {
      const label = escapeHtml(msgs.reShowLabel.replace('{name}', prefs.name));
      this.rootEl.innerHTML = `
        <button type="button" class="neo-reshow-pill" data-neo-action="reshow" aria-label="${label}">
          👁 ${label}
        </button>
      `;
      this.bindRootEvents(state);
      this.renderSettingsPanel(state);
      return;
    }

    const g = state.guidance;
    const sizePx = SIZE_MAP[prefs.size];
    const grad = `linear-gradient(135deg, ${escapeHtml(prefs.colors.primary)}, ${escapeHtml(prefs.colors.accent)})`;

    let bubbleHtml = '';
    if (g) {
      const isTour = g.kind === 'tour' && g.tourMeta;
      const tourPct = isTour
        ? Math.round(((g.tourMeta!.stepIndex + 1) / g.tourMeta!.totalSteps) * 100)
        : 0;

      bubbleHtml = `
        <div class="neo-bubble" role="status" aria-live="polite">
          <div class="neo-bubble-head">
            <div class="neo-bubble-title-wrap">
              <span class="neo-dot" style="background:${escapeHtml(prefs.colors.accent)}"></span>
              <h3 class="neo-bubble-title">${escapeHtml(g.title)}</h3>
            </div>
            <div>
              ${
                prefs.voiceEnabled
                  ? `<button type="button" class="neo-icon-btn" data-neo-action="speak" aria-label="Lire à voix haute" title="Lire à voix haute">🔊</button>`
                  : ''
              }
              <button type="button" class="neo-icon-btn" data-neo-action="close" aria-label="${escapeHtml(msgs.closeLabel)}" title="${escapeHtml(msgs.closeLabel)}">✕</button>
            </div>
          </div>
          <p class="neo-bubble-msg">${escapeHtml(g.message)}</p>
          ${g.detail ? `<p class="neo-bubble-detail">${escapeHtml(g.detail)}</p>` : ''}
          ${
            isTour
              ? `<div class="neo-progress-wrap">
                   <div class="neo-progress-meta">
                     <span>${escapeHtml(msgs.tourProgressLabel)}</span>
                     <span>${g.tourMeta!.stepIndex + 1} / ${g.tourMeta!.totalSteps}</span>
                   </div>
                   <div class="neo-progress-track" role="progressbar" aria-valuenow="${g.tourMeta!.stepIndex + 1}" aria-valuemin="1" aria-valuemax="${g.tourMeta!.totalSteps}">
                     <div class="neo-progress-fill" style="width:${tourPct}%;background:${grad}"></div>
                   </div>
                 </div>
                 <div class="neo-tour-actions">
                   <button type="button" class="neo-btn-ghost" data-neo-action="tour-quit">${escapeHtml(msgs.tourQuit)}</button>
                   <div class="neo-tour-right">
                     <button type="button" class="neo-btn-ghost" data-neo-action="tour-prev" ${g.tourMeta!.stepIndex === 0 ? 'disabled' : ''}>← ${escapeHtml(msgs.tourPrev)}</button>
                     ${
                       g.tourMeta!.stepIndex === g.tourMeta!.totalSteps - 1
                         ? `<button type="button" class="neo-btn-ghost" data-neo-action="tour-restart">${escapeHtml(msgs.tourRestart)}</button>`
                         : ''
                     }
                     <button type="button" class="neo-btn-primary" style="background:${grad}" data-neo-action="tour-next">${escapeHtml(g.actionLabel ?? msgs.tourNext)}</button>
                   </div>
                 </div>`
              : `<div class="neo-actions">
                   ${g.dismissLabel ? `<button type="button" class="neo-btn-ghost" data-neo-action="dismiss">${escapeHtml(g.dismissLabel)}</button>` : ''}
                   ${g.actionLabel ? `<button type="button" class="neo-btn-primary" style="background:${grad}" data-neo-action="accept">${escapeHtml(g.actionLabel)}</button>` : ''}
                 </div>`
          }
        </div>
      `;
    }

    const toolbarHtml = this.showQuickMenu
      ? `<div class="neo-toolbar" role="toolbar" aria-label="Options rapides">
           <button type="button" class="neo-icon-btn" data-neo-action="help" title="Aide" aria-label="Demander de l'aide">❓</button>
           <button type="button" class="neo-icon-btn" data-neo-action="move" title="Déplacer" aria-label="Déplacer la mascotte">✥</button>
           <button type="button" class="neo-icon-btn" data-neo-action="silent" title="Mode silencieux" aria-label="Mode silencieux">${prefs.mode === 'silencieux' ? '🔇' : '🔔'}</button>
           <button type="button" class="neo-icon-btn" data-neo-action="settings" title="Paramètres" aria-label="Ouvrir les paramètres">⚙️</button>
           <button type="button" class="neo-icon-btn" data-neo-action="hide" title="Masquer" aria-label="Masquer la mascotte">👁‍🗨</button>
         </div>`
      : '';

    const svgHtml = renderNeoMascotSvg({
      emotion: state.emotion,
      colors: prefs.colors,
      sizePx,
      name: prefs.name,
      reducedMotion: prefs.reducedMotion,
    });

    this.rootEl.innerHTML = `
      ${bubbleHtml}
      <div class="neo-dock">
        ${toolbarHtml}
        <div class="neo-mascot-wrap">
          <button type="button" class="neo-mascot-btn" data-neo-action="mascot-click" aria-label="Solliciter ${escapeHtml(prefs.name)}" title="${escapeHtml(prefs.name)} — Cliquer pour obtenir de l'aide">
            ${svgHtml}
          </button>
          <button type="button" class="neo-menu-trigger" data-neo-action="toggle-menu" aria-expanded="${this.showQuickMenu}" aria-label="Menu rapide">⚙</button>
        </div>
      </div>
    `;

    this.bindRootEvents(state);
    this.renderSettingsPanel(state);
  }

  private renderSettingsPanel(state: NeoSDKState): void {
    if (!this.showSettings) {
      this.settingsEl.innerHTML = '';
      return;
    }

    const prefs = state.preferences;
    const msgs = this.engine.getMessages();
    const modes: Array<{ id: NeoMode; label: string }> = [
      { id: 'proactif', label: 'Proactif' },
      { id: 'discret', label: 'Discret' },
      { id: 'manuel', label: 'Manuel' },
      { id: 'silencieux', label: 'Silencieux' },
      { id: 'desactive', label: 'Désactivé' },
    ];
    const positions: Array<{ id: NeoPosition; label: string }> = [
      { id: 'bottom-right', label: 'Bas droite' },
      { id: 'bottom-left', label: 'Bas gauche' },
      { id: 'top-right', label: 'Haut droite' },
      { id: 'top-left', label: 'Haut gauche' },
    ];
    const sizes: Array<{ id: NeoSize; label: string }> = [
      { id: 'petite', label: 'Petite' },
      { id: 'normale', label: 'Normale' },
      { id: 'grande', label: 'Grande' },
    ];

    this.settingsEl.innerHTML = `
      <div class="neo-settings-backdrop" data-neo-action="close-settings-bg">
        <div class="neo-settings-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(msgs.settingsTitle.replace('{name}', prefs.name))}">
          <div class="neo-bubble-head">
            <h2 class="neo-bubble-title" style="font-size:16px;">${escapeHtml(msgs.settingsTitle.replace('{name}', prefs.name))}</h2>
            <button type="button" class="neo-icon-btn" data-neo-action="close-settings" aria-label="${escapeHtml(msgs.closeLabel)}">✕</button>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Mode d’intervention</span>
            <div class="neo-choice-grid">
              ${modes
                .map(
                  (m) =>
                    `<button type="button" class="neo-choice-btn" data-neo-mode="${m.id}" aria-pressed="${prefs.mode === m.id}">${m.label}</button>`,
                )
                .join('')}
            </div>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Position</span>
            <div class="neo-choice-grid">
              ${positions
                .map(
                  (p) =>
                    `<button type="button" class="neo-choice-btn" data-neo-pos-set="${p.id}" aria-pressed="${prefs.position === p.id}">${p.label}</button>`,
                )
                .join('')}
            </div>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Taille</span>
            <div class="neo-choice-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">
              ${sizes
                .map(
                  (s) =>
                    `<button type="button" class="neo-choice-btn" data-neo-size="${s.id}" aria-pressed="${prefs.size === s.id}">${s.label}</button>`,
                )
                .join('')}
            </div>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Accessibilité & Thème</span>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-theme" aria-pressed="${prefs.theme === 'dark'}">Thème : ${prefs.theme === 'dark' ? 'Sombre' : 'Clair'}</button>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-sound" aria-pressed="${prefs.soundEnabled}">Sons discrets : ${prefs.soundEnabled ? 'Activés' : 'Désactivés'}</button>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-voice" aria-pressed="${prefs.voiceEnabled}">Lecture vocale : ${prefs.voiceEnabled ? 'Activée' : 'Désactivée'}</button>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-motion" aria-pressed="${prefs.reducedMotion}">Réduire les animations : ${prefs.reducedMotion ? 'Oui' : 'Non'}</button>
          </div>

          <button type="button" class="neo-btn-ghost" data-neo-action="reset-prefs">Réinitialiser les préférences</button>
        </div>
      </div>
    `;

    this.settingsEl.querySelectorAll<HTMLElement>('[data-neo-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-neo-mode') as NeoMode;
        this.engine.updatePreferences({ mode });
      });
    });

    this.settingsEl.querySelectorAll<HTMLElement>('[data-neo-pos-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const position = btn.getAttribute('data-neo-pos-set') as NeoPosition;
        this.dragOffset = { x: 0, y: 0 };
        this.engine.updatePreferences({ position });
      });
    });

    this.settingsEl.querySelectorAll<HTMLElement>('[data-neo-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const size = btn.getAttribute('data-neo-size') as NeoSize;
        this.engine.updatePreferences({ size });
      });
    });

    this.settingsEl.querySelector('[data-neo-action="close-settings"]')?.addEventListener('click', () => this.closeSettings());
    this.settingsEl.querySelector('[data-neo-action="close-settings-bg"]')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.closeSettings();
    });
    this.settingsEl.querySelector('[data-neo-action="toggle-theme"]')?.addEventListener('click', () => {
      this.engine.updatePreferences({ theme: prefs.theme === 'dark' ? 'light' : 'dark' });
    });
    this.settingsEl.querySelector('[data-neo-action="toggle-sound"]')?.addEventListener('click', () => {
      this.engine.updatePreferences({ soundEnabled: !prefs.soundEnabled });
    });
    this.settingsEl.querySelector('[data-neo-action="toggle-voice"]')?.addEventListener('click', () => {
      this.engine.updatePreferences({ voiceEnabled: !prefs.voiceEnabled });
    });
    this.settingsEl.querySelector('[data-neo-action="toggle-motion"]')?.addEventListener('click', () => {
      this.engine.updatePreferences({ reducedMotion: !prefs.reducedMotion });
    });
    this.settingsEl.querySelector('[data-neo-action="reset-prefs"]')?.addEventListener('click', () => {
      this.engine.resetPreferences();
    });
  }

  private bindRootEvents(state: NeoSDKState): void {
    const on = (action: string, handler: () => void) => {
      this.rootEl
        .querySelector(`[data-neo-action="${action}"]`)
        ?.addEventListener('click', handler);
    };

    on('reshow', () => this.engine.updatePreferences({ mode: 'proactif' }));
    on('mascot-click', () => this.engine.requestHelp());
    on('help', () => this.engine.requestHelp());
    on('toggle-menu', () => {
      this.showQuickMenu = !this.showQuickMenu;
      this.render(this.engine.getState());
    });
    on('move', () => {
      const order: NeoPosition[] = ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
      const idx = order.indexOf(state.preferences.position);
      this.dragOffset = { x: 0, y: 0 };
      this.engine.updatePreferences({ position: order[(idx + 1) % order.length] });
    });
    on('silent', () => {
      const next = state.preferences.mode === 'silencieux' ? 'proactif' : 'silencieux';
      this.engine.updatePreferences({ mode: next });
    });
    on('settings', () => this.openSettings());
    on('hide', () => this.engine.updatePreferences({ mode: 'desactive' }));
    on('close', () => this.engine.dismissGuidance(false));
    on('dismiss', () => {
      const kind = state.guidance?.kind;
      this.engine.dismissGuidance(
        kind === 'welcome' || kind === 'idle' || kind === 'navigation',
      );
    });
    on('accept', () => {
      const targetSel = state.guidance?.targetSelector;
      this.engine.acceptGuidance();
      if (targetSel) {
        const el = document.querySelector<HTMLElement>(targetSel);
        el?.scrollIntoView({ behavior: state.preferences.reducedMotion ? 'auto' : 'smooth', block: 'center' });
        el?.focus?.();
      }
    });
    on('speak', () => {
      if (state.guidance) {
        this.audio.speak(
          `${state.guidance.title}. ${state.guidance.message}`,
          true,
          this.engine.getConfig().lang ?? 'fr',
        );
      }
    });
    on('tour-next', () => this.engine.nextTourStep());
    on('tour-prev', () => this.engine.prevTourStep());
    on('tour-quit', () => this.engine.quitTour(false));
    on('tour-restart', () => this.engine.startTour(state.tourId ?? 'default', 0));
  }
}
