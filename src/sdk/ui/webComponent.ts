import { NeoDomObserver } from '../core/domObserver';
import { UniversalNeoEngine } from '../core/universalEngine';
import type {
  NeoCustomEventInput,
  NeoMode,
  NeoPosition,
  NeoSDKConfig,
  NeoSize,
  NeoTheme,
} from '../types';
import { NeoShadowWidget } from './shadowWidget';

const OBSERVED_ATTRS = [
  'name',
  'lang',
  'topic',
  'theme',
  'mode',
  'position',
  'size',
  'primary-color',
  'accent-color',
  'auto-observe',
] as const;

/**
 * Web Component standard <neo-companion> utilisable dans HTML classique,
 * Vue, Angular, Svelte, React ou Next.js avec isolation Shadow DOM complète.
 */
export class NeoCompanionElement extends HTMLElement {
  public static get observedAttributes(): readonly string[] {
    return OBSERVED_ATTRS;
  }

  private engine: UniversalNeoEngine | null = null;
  private observer: NeoDomObserver | null = null;
  private widget: NeoShadowWidget | null = null;

  public connectedCallback(): void {
    if (this.engine) return;

    const cfg: NeoSDKConfig = {
      name: this.getAttribute('name') ?? undefined,
      lang: this.getAttribute('lang') ?? 'fr',
      topic: this.getAttribute('topic') ?? undefined,
      theme: (this.getAttribute('theme') as NeoTheme) ?? undefined,
      mode: (this.getAttribute('mode') as NeoMode) ?? undefined,
      position: (this.getAttribute('position') as NeoPosition) ?? undefined,
      size: (this.getAttribute('size') as NeoSize) ?? undefined,
      autoObserveDom: this.getAttribute('auto-observe') !== 'false',
      colors: {
        ...(this.getAttribute('primary-color')
          ? { primary: this.getAttribute('primary-color')! }
          : {}),
        ...(this.getAttribute('accent-color')
          ? { accent: this.getAttribute('accent-color')! }
          : {}),
      },
    };

    this.engine = new UniversalNeoEngine(cfg);
    this.widget = new NeoShadowWidget(this.engine, this);

    if (cfg.autoObserveDom) {
      this.observer = new NeoDomObserver(this.engine);
      this.observer.start();
    }

    this.engine.triggerFirstVisitWelcome();
  }

  public attributeChangedCallback(name: string, _oldVal: string | null, newVal: string | null): void {
    if (!this.engine || newVal === null) return;
    switch (name) {
      case 'name':
        this.engine.configure({ name: newVal });
        break;
      case 'lang':
        this.engine.configure({ lang: newVal });
        break;
      case 'topic':
        this.engine.configure({ topic: newVal });
        break;
      case 'theme':
        this.engine.configure({ theme: newVal as NeoTheme });
        break;
      case 'mode':
        this.engine.configure({ mode: newVal as NeoMode });
        break;
      case 'position':
        this.engine.configure({ position: newVal as NeoPosition });
        break;
      case 'size':
        this.engine.configure({ size: newVal as NeoSize });
        break;
      case 'primary-color':
        this.engine.configure({ colors: { primary: newVal } });
        break;
      case 'accent-color':
        this.engine.configure({ colors: { accent: newVal } });
        break;
    }
  }

  public disconnectedCallback(): void {
    this.observer?.destroy();
    this.observer = null;
    this.widget?.destroy();
    this.widget = null;
    this.engine = null;
  }

  public emitEvent(event: NeoCustomEventInput): void {
    this.engine?.emit(event);
  }

  public startTour(tourId = 'default'): void {
    this.engine?.startTour(tourId);
  }

  public getEngine(): UniversalNeoEngine | null {
    return this.engine;
  }
}

export function registerNeoWebComponent(tagName = 'neo-companion'): void {
  if (typeof window !== 'undefined' && 'customElements' in window) {
    if (!window.customElements.get(tagName)) {
      window.customElements.define(tagName, NeoCompanionElement);
    }
  }
}
