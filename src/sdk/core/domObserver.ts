import type { UniversalNeoEngine } from './universalEngine';

const SENSITIVE_AUTOCOMPLETE = ['password', 'new-password', 'current-password', 'cc-', 'one-time-code'];

/**
 * Détecteur DOM universel et non intrusif.
 * Respecte strictement la confidentialité : ne lit, n'enregistre et ne transmet
 * jamais le contenu des mots de passe ni des champs sensibles.
 */
export class NeoDomObserver {
  private engine: UniversalNeoEngine;
  private root: HTMLElement | Document;
  private sensitiveSelectors: string[];
  private idleTimer: number | null = null;
  private idleFired = false;
  private cleanupFns: Array<() => void> = [];

  constructor(
    engine: UniversalNeoEngine,
    options?: {
      rootSelector?: string;
      sensitiveFieldSelectors?: string[];
    },
  ) {
    this.engine = engine;
    const customRoot = options?.rootSelector
      ? document.querySelector<HTMLElement>(options.rootSelector)
      : null;
    this.root = customRoot ?? document;
    this.sensitiveSelectors = options?.sensitiveFieldSelectors ?? [];
  }

  public start(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const onInvalid = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target || !this.isFormControl(target)) return;
      this.reportControlValidity(target);
    };

    const onBlur = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target || !this.isFormControl(target)) return;

      // Ne valide au blur que si le champ a été touché ou marqué aria-invalid
      const ariaInvalid = target.getAttribute('aria-invalid') === 'true';
      const hasContent = this.hasNonEmptyValueSafely(target);
      if (ariaInvalid || hasContent) {
        if ('checkValidity' in target && !target.checkValidity()) {
          this.reportControlValidity(target);
        } else if (ariaInvalid) {
          this.emitInvalidFromAttributes(target, 'customError');
        }
      }
    };

    const onSubmit = (e: Event) => {
      const form = e.target as HTMLFormElement | null;
      if (!form || form.tagName !== 'FORM') return;

      const controls = Array.from(form.elements).filter((el): el is HTMLInputElement =>
        this.isFormControl(el as HTMLElement),
      );
      const firstInvalid = controls.find(
        (el) =>
          (typeof el.checkValidity === 'function' && !el.checkValidity()) ||
          el.getAttribute('aria-invalid') === 'true',
      );

      if (firstInvalid) {
        this.reportControlValidity(firstInvalid);
        return;
      }

      if (form.hasAttribute('data-neo-success') || form.hasAttribute('data-neo-activity')) {
        this.engine.emit({
          type: 'form:success',
          context: form.getAttribute('data-neo-activity') ?? form.id ?? 'form',
          message: form.getAttribute('data-neo-success') ?? undefined,
        });
      }
    };

    const onClick = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const helpTrigger = target.closest<HTMLElement>('[data-neo-help]');
      if (helpTrigger) {
        const ctx = helpTrigger.getAttribute('data-neo-help') || undefined;
        const targetSel = helpTrigger.getAttribute('data-neo-target-selector') || undefined;
        this.engine.requestHelp(ctx, targetSel);
        return;
      }

      const pageTrigger = target.closest<HTMLElement>('[data-neo-page]');
      if (pageTrigger) {
        const page = pageTrigger.getAttribute('data-neo-page');
        if (page) {
          this.engine.emit({ type: 'page:changed', context: page });
        }
      }
    };

    const onRouteChange = () => {
      const page =
        window.location.hash.replace(/^#\/?/, '') ||
        window.location.pathname.replace(/^\/+|\/+$/g, '') ||
        'accueil';
      this.engine.emit({ type: 'page:changed', context: page });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (this.engine.getState().preferences.mode === 'desactive') {
          this.engine.updatePreferences({ mode: 'proactif' });
        } else {
          this.engine.requestHelp();
        }
      } else if (e.key === 'Escape' && this.engine.getState().guidance) {
        this.engine.dismissGuidance(false);
      }
    };

    const resetIdle = () => {
      if (this.idleFired) {
        this.idleFired = false;
        this.engine.emit({ type: 'user:active' });
      }
      this.scheduleIdle();
    };

    this.root.addEventListener('invalid', onInvalid, true);
    this.root.addEventListener('blur', onBlur, true);
    this.root.addEventListener('submit', onSubmit, true);
    this.root.addEventListener('click', onClick, false);
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', resetIdle, { passive: true });
    window.addEventListener('keydown', resetIdle, { passive: true });
    window.addEventListener('scroll', resetIdle, { passive: true });

    this.scheduleIdle();

    this.cleanupFns.push(() => {
      this.root.removeEventListener('invalid', onInvalid, true);
      this.root.removeEventListener('blur', onBlur, true);
      this.root.removeEventListener('submit', onSubmit, true);
      this.root.removeEventListener('click', onClick, false);
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('keydown', resetIdle);
      window.removeEventListener('scroll', resetIdle);
      if (this.idleTimer !== null) {
        window.clearTimeout(this.idleTimer);
        this.idleTimer = null;
      }
    });
  }

  public destroy(): void {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }

  private scheduleIdle(): void {
    if (this.idleTimer !== null) {
      window.clearTimeout(this.idleTimer);
    }
    const delay = this.engine.getState().preferences.inactivityDelayMs;
    this.idleTimer = window.setTimeout(() => {
      const mode = this.engine.getState().preferences.mode;
      if (mode === 'desactive' || mode === 'silencieux') return;
      this.idleFired = true;
      this.engine.emit({ type: 'user:idle', context: this.engine.getState().currentPage });
    }, delay);
  }

  private isFormControl(
    el: HTMLElement,
  ): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
    return el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA';
  }

  /**
   * Vérifie uniquement si un champ est non vide sans jamais exposer ni lire son contenu sensible.
   */
  private hasNonEmptyValueSafely(
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  ): boolean {
    if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'checkbox') {
      return (el as HTMLInputElement).checked;
    }
    return el.value.length > 0;
  }

  private isSensitiveField(
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  ): boolean {
    if (el.hasAttribute('data-neo-sensitive')) return true;
    if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'password') return true;
    const ac = (el.getAttribute('autocomplete') ?? '').toLowerCase();
    if (SENSITIVE_AUTOCOMPLETE.some((token) => ac.includes(token))) return true;
    return this.sensitiveSelectors.some((sel) => {
      try {
        return el.matches(sel);
      } catch {
        return false;
      }
    });
  }

  private reportControlValidity(
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  ): void {
    const validity = el.validity;
    if (!validity || validity.valid) {
      if (el.getAttribute('aria-invalid') === 'true') {
        this.emitInvalidFromAttributes(el, 'customError');
      }
      return;
    }

    let errorType = 'invalid';
    if (validity.valueMissing) errorType = 'valueMissing';
    else if (validity.typeMismatch) errorType = 'typeMismatch';
    else if (validity.tooShort) errorType = 'tooShort';
    else if (validity.patternMismatch) errorType = 'patternMismatch';
    else if (validity.rangeUnderflow || validity.rangeOverflow) errorType = 'rangeError';

    this.emitInvalidFromAttributes(el, errorType);
  }

  private emitInvalidFromAttributes(
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
    errorType: string,
  ): void {
    // Sécurité : pour les champs sensibles (ex: mot de passe), on ne lit jamais el.value ni el.validationMessage dynamique contenant la valeur
    const sensitive = this.isSensitiveField(el);
    const fieldId = el.id || el.name || 'field';
    const fieldLabel = this.resolveFieldLabel(el);
    const targetSelector = this.buildSafeSelector(el);

    const hintsAttr = el.getAttribute('data-neo-hints');
    const hint1 = el.getAttribute('data-neo-hint-1');
    const hint2 = el.getAttribute('data-neo-hint-2');
    const hint3 = el.getAttribute('data-neo-hint-3');
    const hints = hintsAttr
      ? hintsAttr.split('|').map((s) => s.trim()).filter(Boolean)
      : [hint1, hint2, hint3].filter((x): x is string => Boolean(x));

    const eventType = errorType === 'valueMissing' ? 'field:required' : 'form:error';
    const message =
      el.getAttribute('data-neo-error-message') ??
      (!sensitive && el.validationMessage ? el.validationMessage : undefined);

    this.engine.emit({
      type: eventType,
      fieldId,
      fieldLabel,
      errorType,
      targetSelector,
      message,
      hints: hints.length > 0 ? hints : undefined,
      severity: errorType === 'valueMissing' ? 'medium' : 'high',
    });
  }

  private resolveFieldLabel(el: HTMLElement): string {
    const aria = el.getAttribute('aria-label');
    if (aria) return aria;
    if (el.id) {
      const label = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(el.id)}"]`);
      if (label?.textContent) return label.textContent.trim();
    }
    const parentLabel = el.closest('label');
    if (parentLabel?.textContent) return parentLabel.textContent.trim();
    return el.getAttribute('placeholder') || el.getAttribute('name') || 'Champ';
  }

  private buildSafeSelector(el: HTMLElement): string | undefined {
    const neoTarget = el.getAttribute('data-neo-target');
    if (neoTarget) return `[data-neo-target="${CSS.escape(neoTarget)}"]`;
    if (el.id) return `#${CSS.escape(el.id)}`;
    const name = el.getAttribute('name');
    if (name) return `[name="${CSS.escape(name)}"]`;
    return undefined;
  }
}
