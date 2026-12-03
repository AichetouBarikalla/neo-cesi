var B = Object.defineProperty;
var O = (n, e, t) => e in n ? B(n, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : n[e] = t;
var h = (n, e, t) => O(n, typeof e != "symbol" ? e + "" : e, t);
const D = ["password", "new-password", "current-password", "cc-", "one-time-code"];
class I {
  constructor(e, t) {
    h(this, "engine");
    h(this, "root");
    h(this, "sensitiveSelectors");
    h(this, "idleTimer", null);
    h(this, "idleFired", !1);
    h(this, "cleanupFns", []);
    this.engine = e;
    const s = t != null && t.rootSelector ? document.querySelector(t.rootSelector) : null;
    this.root = s ?? document, this.sensitiveSelectors = (t == null ? void 0 : t.sensitiveFieldSelectors) ?? [];
  }
  start() {
    if (typeof window > "u" || typeof document > "u") return;
    const e = (r) => {
      const d = r.target;
      !d || !this.isFormControl(d) || this.reportControlValidity(d);
    }, t = (r) => {
      const d = r.target;
      if (!d || !this.isFormControl(d)) return;
      const f = d.getAttribute("aria-invalid") === "true", m = this.hasNonEmptyValueSafely(d);
      (f || m) && ("checkValidity" in d && !d.checkValidity() ? this.reportControlValidity(d) : f && this.emitInvalidFromAttributes(d, "customError"));
    }, s = (r) => {
      const d = r.target;
      if (!d || d.tagName !== "FORM") return;
      const m = Array.from(d.elements).filter(
        (x) => this.isFormControl(x)
      ).find(
        (x) => typeof x.checkValidity == "function" && !x.checkValidity() || x.getAttribute("aria-invalid") === "true"
      );
      if (m) {
        this.reportControlValidity(m);
        return;
      }
      (d.hasAttribute("data-neo-success") || d.hasAttribute("data-neo-activity")) && this.engine.emit({
        type: "form:success",
        context: d.getAttribute("data-neo-activity") ?? d.id ?? "form",
        message: d.getAttribute("data-neo-success") ?? void 0
      });
    }, i = (r) => {
      const d = r.target;
      if (!d) return;
      const f = d.closest("[data-neo-help]");
      if (f) {
        const x = f.getAttribute("data-neo-help") || void 0, w = f.getAttribute("data-neo-target-selector") || void 0;
        this.engine.requestHelp(x, w);
        return;
      }
      const m = d.closest("[data-neo-page]");
      if (m) {
        const x = m.getAttribute("data-neo-page");
        x && this.engine.emit({ type: "page:changed", context: x });
      }
    }, o = () => {
      const r = window.location.hash.replace(/^#\/?/, "") || window.location.pathname.replace(/^\/+|\/+$/g, "") || "accueil";
      this.engine.emit({ type: "page:changed", context: r });
    }, a = (r) => {
      r.altKey && r.key.toLowerCase() === "n" ? (r.preventDefault(), this.engine.getState().preferences.mode === "desactive" ? this.engine.updatePreferences({ mode: "proactif" }) : this.engine.requestHelp()) : r.key === "Escape" && this.engine.getState().guidance && this.engine.dismissGuidance(!1);
    }, g = () => {
      this.idleFired && (this.idleFired = !1, this.engine.emit({ type: "user:active" })), this.scheduleIdle();
    };
    this.root.addEventListener("invalid", e, !0), this.root.addEventListener("blur", t, !0), this.root.addEventListener("submit", s, !0), this.root.addEventListener("click", i, !1), window.addEventListener("popstate", o), window.addEventListener("hashchange", o), window.addEventListener("keydown", a), window.addEventListener("pointerdown", g, { passive: !0 }), window.addEventListener("keydown", g, { passive: !0 }), window.addEventListener("scroll", g, { passive: !0 }), this.scheduleIdle(), this.cleanupFns.push(() => {
      this.root.removeEventListener("invalid", e, !0), this.root.removeEventListener("blur", t, !0), this.root.removeEventListener("submit", s, !0), this.root.removeEventListener("click", i, !1), window.removeEventListener("popstate", o), window.removeEventListener("hashchange", o), window.removeEventListener("keydown", a), window.removeEventListener("pointerdown", g), window.removeEventListener("keydown", g), window.removeEventListener("scroll", g), this.idleTimer !== null && (window.clearTimeout(this.idleTimer), this.idleTimer = null);
    });
  }
  destroy() {
    this.cleanupFns.forEach((e) => e()), this.cleanupFns = [];
  }
  scheduleIdle() {
    this.idleTimer !== null && window.clearTimeout(this.idleTimer);
    const e = this.engine.getState().preferences.inactivityDelayMs;
    this.idleTimer = window.setTimeout(() => {
      const t = this.engine.getState().preferences.mode;
      t === "desactive" || t === "silencieux" || (this.idleFired = !0, this.engine.emit({ type: "user:idle", context: this.engine.getState().currentPage }));
    }, e);
  }
  isFormControl(e) {
    return e.tagName === "INPUT" || e.tagName === "SELECT" || e.tagName === "TEXTAREA";
  }
  /**
   * Vérifie uniquement si un champ est non vide sans jamais exposer ni lire son contenu sensible.
   */
  hasNonEmptyValueSafely(e) {
    return e.tagName === "INPUT" && e.type === "checkbox" ? e.checked : e.value.length > 0;
  }
  isSensitiveField(e) {
    if (e.hasAttribute("data-neo-sensitive") || e.tagName === "INPUT" && e.type === "password") return !0;
    const t = (e.getAttribute("autocomplete") ?? "").toLowerCase();
    return D.some((s) => t.includes(s)) ? !0 : this.sensitiveSelectors.some((s) => {
      try {
        return e.matches(s);
      } catch {
        return !1;
      }
    });
  }
  reportControlValidity(e) {
    const t = e.validity;
    if (!t || t.valid) {
      e.getAttribute("aria-invalid") === "true" && this.emitInvalidFromAttributes(e, "customError");
      return;
    }
    let s = "invalid";
    t.valueMissing ? s = "valueMissing" : t.typeMismatch ? s = "typeMismatch" : t.tooShort ? s = "tooShort" : t.patternMismatch ? s = "patternMismatch" : (t.rangeUnderflow || t.rangeOverflow) && (s = "rangeError"), this.emitInvalidFromAttributes(e, s);
  }
  emitInvalidFromAttributes(e, t) {
    const s = this.isSensitiveField(e), i = e.id || e.name || "field", o = this.resolveFieldLabel(e), a = this.buildSafeSelector(e), g = e.getAttribute("data-neo-hints"), r = e.getAttribute("data-neo-hint-1"), d = e.getAttribute("data-neo-hint-2"), f = e.getAttribute("data-neo-hint-3"), m = g ? g.split("|").map((c) => c.trim()).filter(Boolean) : [r, d, f].filter((c) => !!c), x = t === "valueMissing" ? "field:required" : "form:error", w = e.getAttribute("data-neo-error-message") ?? (!s && e.validationMessage ? e.validationMessage : void 0);
    this.engine.emit({
      type: x,
      fieldId: i,
      fieldLabel: o,
      errorType: t,
      targetSelector: a,
      message: w,
      hints: m.length > 0 ? m : void 0,
      severity: t === "valueMissing" ? "medium" : "high"
    });
  }
  resolveFieldLabel(e) {
    const t = e.getAttribute("aria-label");
    if (t) return t;
    if (e.id) {
      const i = document.querySelector(`label[for="${CSS.escape(e.id)}"]`);
      if (i != null && i.textContent) return i.textContent.trim();
    }
    const s = e.closest("label");
    return s != null && s.textContent ? s.textContent.trim() : e.getAttribute("placeholder") || e.getAttribute("name") || "Champ";
  }
  buildSafeSelector(e) {
    const t = e.getAttribute("data-neo-target");
    if (t) return `[data-neo-target="${CSS.escape(t)}"]`;
    if (e.id) return `#${CSS.escape(e.id)}`;
    const s = e.getAttribute("name");
    if (s) return `[name="${CSS.escape(s)}"]`;
  }
}
function L(n = 1) {
  const e = Math.max(0.25, Math.min(1.5, Number(n.toFixed(2))));
  return {
    frequencyMultiplier: e,
    detailLevel: 2,
    consecutiveRefusals: 0,
    totalRefusals: 0,
    totalHelpRequests: 0,
    totalAccepted: 0,
    spontaneousCooldownMs: Math.round(12e3 / e),
    statusLabel: T(e, 2)
  };
}
function T(n, e) {
  return n <= 0.5 ? "Ultra-discret" : n < 0.85 ? "Discret" : e === 3 && n >= 1.15 ? "Accompagnement enrichi" : "Équilibré";
}
const E = {
  recordRefusal(n) {
    const e = n.consecutiveRefusals + 1, t = e >= 2 ? 0.25 : 0.15, s = Math.max(
      0.25,
      Number((n.frequencyMultiplier - t).toFixed(2))
    ), i = e >= 2 ? 1 : n.detailLevel, o = Math.min(6e4, Math.round(12e3 / s));
    return {
      ...n,
      frequencyMultiplier: s,
      detailLevel: i,
      consecutiveRefusals: e,
      totalRefusals: n.totalRefusals + 1,
      spontaneousCooldownMs: o,
      statusLabel: T(s, i)
    };
  },
  recordAcceptance(n) {
    const e = Math.min(
      1.4,
      Number((n.frequencyMultiplier + 0.1).toFixed(2))
    ), t = n.detailLevel === 1 ? 2 : n.detailLevel, s = Math.max(7e3, Math.round(12e3 / e));
    return {
      ...n,
      frequencyMultiplier: e,
      detailLevel: t,
      consecutiveRefusals: 0,
      totalAccepted: n.totalAccepted + 1,
      spontaneousCooldownMs: s,
      statusLabel: T(e, t)
    };
  },
  recordHelpRequest(n) {
    const e = n.totalHelpRequests + 1, t = Math.min(
      1.5,
      Number((n.frequencyMultiplier + 0.15).toFixed(2))
    ), s = e >= 2 ? 3 : 2, i = Math.max(6e3, Math.round(12e3 / t));
    return {
      ...n,
      frequencyMultiplier: t,
      detailLevel: s,
      consecutiveRefusals: 0,
      totalHelpRequests: e,
      spontaneousCooldownMs: i,
      statusLabel: T(t, s)
    };
  },
  canIntervene(n, e, t, s, i, o = Date.now()) {
    return n === "desactive" || n === "silencieux" || n === "manuel" || n === "discret" && (t === "navigation" || t === "idle" && e.consecutiveRefusals >= 1 || t === "custom" && s === "low") || e.consecutiveRefusals >= 2 && (t === "navigation" || t === "idle") ? !1 : t === "error" || t === "success" || t === "welcome" || s === "high" ? !0 : o - i >= e.spontaneousCooldownMs;
  }
}, G = {
  welcomeTitle: "Bienvenue avec {name}",
  welcomeMessage: "Bonjour ! Je suis {name}, votre compagnon numérique. Souhaitez-vous une visite guidée ou explorer librement ?",
  welcomeAction: "Découvrir",
  welcomeDismiss: "Plus tard",
  idleTitle: "Besoin d’un coup de pouce ?",
  idleMessage: "Je peux vous orienter sur cette étape si vous hésitez.",
  idleAction: "Voir l’élément",
  idleDismiss: "Non merci",
  helpTitle: "Assistance contextuelle",
  helpFallback: "Je reste à vos côtés : interagissez avec la page ou sollicitez-moi dès qu’un champ ou une étape vous pose question.",
  requiredFieldHint: "Le champ « {field} » est obligatoire pour continuer.",
  invalidFieldHint: "Vérifiez le format saisi dans « {field} ».",
  successTitle: "Bien joué !",
  successMessage: "Action validée avec succès.",
  tourNext: "Suivant",
  tourPrev: "Précédent",
  tourQuit: "Quitter la visite",
  tourRestart: "Relancer",
  tourFinish: "Terminer",
  tourProgressLabel: "Progression",
  settingsTitle: "Paramètres de {name}",
  closeLabel: "Fermer",
  reShowLabel: "Réafficher {name}"
}, R = {
  welcomeTitle: "Welcome with {name}",
  welcomeMessage: "Hello! I am {name}, your interface companion. Would you like a quick guided tour or explore freely?",
  welcomeAction: "Start tour",
  welcomeDismiss: "Later",
  idleTitle: "Need a quick hint?",
  idleMessage: "I can highlight the next useful element if you feel stuck.",
  idleAction: "Highlight element",
  idleDismiss: "No thanks",
  helpTitle: "Contextual help",
  helpFallback: "I am here whenever you need guidance: interact with the page or ask me for help anytime.",
  requiredFieldHint: 'The "{field}" field is required to continue.',
  invalidFieldHint: 'Please check the format entered in "{field}".',
  successTitle: "Well done!",
  successMessage: "Action completed successfully.",
  tourNext: "Next",
  tourPrev: "Previous",
  tourQuit: "Leave tour",
  tourRestart: "Restart",
  tourFinish: "Finish",
  tourProgressLabel: "Progress",
  settingsTitle: "{name} Settings",
  closeLabel: "Close",
  reShowLabel: "Show {name}"
};
function F(n = "fr", e) {
  return {
    ...n.toLowerCase().startsWith("en") ? R : G,
    ...e ?? {}
  };
}
function A(n, e) {
  return n.replace(/\{(\w+)\}/g, (t, s) => e[s] ?? "");
}
function S(n) {
  return `${n}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
const W = {
  primary: "#7C3AED",
  secondary: "#0B1026",
  accent: "#2DD4BF"
};
class P {
  constructor(e = {}) {
    h(this, "config");
    h(this, "messages");
    h(this, "rules");
    h(this, "guidedTours");
    h(this, "state");
    h(this, "listeners", /* @__PURE__ */ new Set());
    h(this, "errorStreaks", {});
    h(this, "idleNotifiedPages", {});
    h(this, "lastSpontaneousAt", 0);
    this.config = e, this.messages = F(e.lang ?? "fr", e.messages), this.rules = [...e.rules ?? []], this.guidedTours = { ...e.guidedTours ?? {} };
    const t = this.loadPreferences(e), s = L(e.interventionFrequency ?? 1);
    this.state = {
      emotion: t.mode === "silencieux" ? "silence" : "repos",
      guidance: null,
      preferences: t,
      adaptive: s,
      currentPage: this.detectInitialPage(),
      tourActive: !1,
      tourId: null,
      tourStepIndex: 0,
      metrics: {
        assistanceOffered: 0,
        assistanceAccepted: 0,
        assistanceRefused: 0,
        errorsCorrected: 0,
        completedTasks: [],
        eventLog: []
      }
    };
  }
  storageKey() {
    return `neo_sdk_prefs_${(this.config.storageNamespace ?? "default").replace(/[^a-zA-Z0-9_-]/g, "_")}_v1`;
  }
  detectInitialPage() {
    return typeof window > "u" ? "accueil" : window.location.pathname.replace(/^\/+|\/+$/g, "") || "accueil";
  }
  loadPreferences(e) {
    const t = {
      name: e.name ?? "NÉO",
      mode: e.mode ?? "proactif",
      style: e.style ?? "bienveillant",
      size: e.size ?? "normale",
      position: e.position ?? "bottom-right",
      theme: e.theme ?? "dark",
      colors: {
        ...W,
        ...e.colors ?? {}
      },
      soundEnabled: e.soundEnabled ?? !1,
      voiceEnabled: e.voiceEnabled ?? !1,
      reducedMotion: e.reducedMotion ?? !1,
      inactivityDelayMs: e.inactivityDelayMs ?? 12e3,
      hasVisitedBefore: !1
    };
    if (typeof window > "u") return t;
    try {
      const s = window.localStorage.getItem(this.storageKey());
      if (!s) return t;
      const i = JSON.parse(s);
      return {
        ...t,
        ...i,
        colors: {
          ...t.colors,
          ...i.colors ?? {}
        }
      };
    } catch {
      return t;
    }
  }
  savePreferences(e) {
    if (!(typeof window > "u"))
      try {
        window.localStorage.setItem(this.storageKey(), JSON.stringify(e));
      } catch {
      }
  }
  getState() {
    return this.state;
  }
  getConfig() {
    return this.config;
  }
  getMessages() {
    return this.messages;
  }
  subscribe(e) {
    return this.listeners.add(e), e(this.state), () => {
      this.listeners.delete(e);
    };
  }
  emitState() {
    this.listeners.forEach((e) => e(this.state));
  }
  configure(e) {
    this.config = {
      ...this.config,
      ...e,
      colors: e.colors ? { ...this.config.colors, ...e.colors } : this.config.colors,
      pages: e.pages ? { ...this.config.pages, ...e.pages } : this.config.pages,
      messages: e.messages ? { ...this.config.messages, ...e.messages } : this.config.messages
    }, (e.lang || e.messages) && (this.messages = F(this.config.lang ?? "fr", this.config.messages)), e.rules && (this.rules = [...e.rules]), e.guidedTours && (this.guidedTours = { ...this.guidedTours, ...e.guidedTours });
    const t = {};
    e.name !== void 0 && (t.name = e.name), e.mode !== void 0 && (t.mode = e.mode), e.style !== void 0 && (t.style = e.style), e.size !== void 0 && (t.size = e.size), e.position !== void 0 && (t.position = e.position), e.theme !== void 0 && (t.theme = e.theme), e.soundEnabled !== void 0 && (t.soundEnabled = e.soundEnabled), e.voiceEnabled !== void 0 && (t.voiceEnabled = e.voiceEnabled), e.reducedMotion !== void 0 && (t.reducedMotion = e.reducedMotion), e.inactivityDelayMs !== void 0 && (t.inactivityDelayMs = e.inactivityDelayMs), e.colors && (t.colors = { ...this.state.preferences.colors, ...e.colors }), Object.keys(t).length > 0 ? this.updatePreferences(t) : this.emitState();
  }
  registerRule(e) {
    this.rules = [...this.rules.filter((t) => t.id !== e.id), e];
  }
  registerTour(e, t) {
    this.guidedTours[e] = t;
  }
  updatePreferences(e) {
    const t = this.state.preferences.mode, s = {
      ...this.state.preferences,
      ...e,
      colors: e.colors ? { ...this.state.preferences.colors, ...e.colors } : this.state.preferences.colors
    };
    this.savePreferences(s);
    let i = this.state.emotion, o = this.state.guidance, a = this.state.tourActive;
    s.mode === "silencieux" ? (i = "silence", o = null, a = !1) : s.mode === "desactive" ? (o = null, a = !1) : (t === "silencieux" || t === "desactive") && (i = "repos"), this.state = {
      ...this.state,
      preferences: s,
      emotion: i,
      guidance: o,
      tourActive: a
    }, this.emitState();
  }
  resetPreferences() {
    if (typeof window < "u")
      try {
        window.localStorage.removeItem(this.storageKey());
      } catch {
      }
    const e = this.loadPreferences({ ...this.config });
    e.hasVisitedBefore = !0, this.savePreferences(e), this.state = {
      ...this.state,
      preferences: e,
      adaptive: L(this.config.interventionFrequency ?? 1),
      emotion: e.mode === "silencieux" ? "silence" : "repos",
      guidance: null,
      tourActive: !1
    }, this.emitState();
  }
  setEmotion(e) {
    const t = this.state.preferences.mode === "silencieux" ? "silence" : e;
    this.state = { ...this.state, emotion: t }, this.emitState();
  }
  triggerFirstVisitWelcome() {
    if (this.config.welcomeOnFirstVisit === !1 || this.state.preferences.hasVisitedBefore) return;
    this.updatePreferences({ hasVisitedBefore: !0 });
    const e = this.state.preferences.mode;
    if (!E.canIntervene(e, this.state.adaptive, "welcome", "medium", 0))
      return;
    const t = Object.keys(this.guidedTours).length > 0, s = this.state.preferences.name;
    this.offerGuidance(
      {
        id: S("welcome"),
        kind: "welcome",
        title: A(this.messages.welcomeTitle, { name: s }),
        message: A(this.messages.welcomeMessage, { name: s }),
        severity: "medium",
        showArrow: !1,
        actionLabel: t ? this.messages.welcomeAction : void 0,
        dismissLabel: this.messages.welcomeDismiss
      },
      "accueil",
      !0
    );
  }
  startTour(e = "default", t = 0) {
    var g;
    const s = this.guidedTours[e] ?? Object.values(this.guidedTours)[0] ?? [];
    if (s.length === 0) return !1;
    this.state.preferences.mode === "desactive" && this.updatePreferences({ mode: "proactif" });
    const i = Math.max(0, Math.min(s.length - 1, t)), o = s[i];
    (g = o.onEnter) == null || g.call(o), this.recordLog("tour:started", e, `Visite guidée « ${e} » démarrée`);
    const a = !!(o.isFinal || i === s.length - 1);
    return this.state = {
      ...this.state,
      tourActive: !0,
      tourId: e,
      tourStepIndex: i,
      emotion: a ? "reussite" : "accueil",
      guidance: {
        id: S("tour"),
        kind: "tour",
        title: o.title,
        message: o.message,
        targetSelector: o.targetSelector,
        severity: "high",
        showArrow: !!o.targetSelector,
        actionLabel: a ? this.messages.tourFinish : this.messages.tourNext,
        dismissLabel: this.messages.tourQuit,
        tourMeta: {
          tourId: e,
          stepIndex: i,
          totalSteps: s.length
        }
      }
    }, this.emitState(), !0;
  }
  goToTourStep(e) {
    var a;
    const t = this.state.tourId ?? "default", s = this.guidedTours[t] ?? Object.values(this.guidedTours)[0] ?? [];
    if (e < 0) return;
    if (e >= s.length) {
      this.quitTour(!0);
      return;
    }
    const i = s[e];
    (a = i.onEnter) == null || a.call(i);
    const o = !!(i.isFinal || e === s.length - 1);
    this.state = {
      ...this.state,
      tourActive: !0,
      tourId: t,
      tourStepIndex: e,
      emotion: o ? "reussite" : "assistance",
      guidance: {
        id: S("tour"),
        kind: "tour",
        title: i.title,
        message: i.message,
        targetSelector: i.targetSelector,
        severity: "high",
        showArrow: !!i.targetSelector,
        actionLabel: o ? this.messages.tourFinish : this.messages.tourNext,
        dismissLabel: this.messages.tourQuit,
        tourMeta: {
          tourId: t,
          stepIndex: e,
          totalSteps: s.length
        }
      }
    }, this.emitState();
  }
  nextTourStep() {
    this.goToTourStep(this.state.tourStepIndex + 1);
  }
  prevTourStep() {
    this.goToTourStep(this.state.tourStepIndex - 1);
  }
  quitTour(e = !1) {
    this.state = {
      ...this.state,
      tourActive: !1,
      tourId: null,
      tourStepIndex: 0,
      guidance: null,
      emotion: this.state.preferences.mode === "silencieux" ? "silence" : e ? "reussite" : "repos"
    }, this.emitState();
  }
  requestHelp(e, t) {
    var r;
    if (this.state.preferences.mode === "desactive") return;
    const s = E.recordHelpRequest(this.state.adaptive), i = e ?? this.state.currentPage, o = (r = this.config.pages) == null ? void 0 : r[i];
    this.recordLog("help:requested", i, `Aide demandée (${i})`), this.state = { ...this.state, adaptive: s };
    const a = o ? `${this.messages.helpTitle} • ${o.title}` : this.messages.helpTitle, g = o ? `${o.summary}${o.nextHint ? ` ${o.nextHint}` : ""}` : this.messages.helpFallback;
    this.offerGuidance(
      {
        id: S("help"),
        kind: "help",
        title: a,
        message: g,
        targetSelector: t ?? (o == null ? void 0 : o.targetSelector),
        severity: "high",
        showArrow: !!(t ?? (o == null ? void 0 : o.targetSelector)),
        actionLabel: t ?? (o == null ? void 0 : o.targetSelector) ? this.messages.idleAction : void 0,
        dismissLabel: this.messages.closeLabel
      },
      "assistance",
      !1
    );
  }
  acceptGuidance() {
    const e = this.state.guidance;
    if (!e) return;
    if (e.kind === "welcome" && Object.keys(this.guidedTours).length > 0) {
      this.startTour();
      return;
    }
    if (e.kind === "tour") {
      this.nextTourStep();
      return;
    }
    const t = E.recordAcceptance(this.state.adaptive);
    this.recordLog("guidance:accepted", e.kind, `Assistance acceptée (${e.kind})`), this.state = {
      ...this.state,
      adaptive: t,
      emotion: "assistance",
      metrics: {
        ...this.state.metrics,
        assistanceAccepted: this.state.metrics.assistanceAccepted + 1
      }
    }, this.emitState();
  }
  dismissGuidance(e = !1) {
    const t = this.state.guidance;
    if (!t) return;
    if (t.kind === "tour") {
      this.quitTour(!1);
      return;
    }
    const s = e ? E.recordRefusal(this.state.adaptive) : this.state.adaptive;
    this.recordLog(
      "guidance:dismissed",
      t.kind,
      e ? "Proposition d’aide refusée" : "Indication fermée"
    ), this.state = {
      ...this.state,
      adaptive: s,
      guidance: null,
      emotion: this.state.preferences.mode === "silencieux" ? "silence" : "repos",
      metrics: {
        ...this.state.metrics,
        assistanceRefused: this.state.metrics.assistanceRefused + (e ? 1 : 0)
      }
    }, this.emitState();
  }
  /**
   * Point d'entrée universel pour tout événement standard ou personnalisé.
   */
  emit(e) {
    var w, c;
    const t = this.state.preferences.mode, s = e.type;
    if (e.tourSteps && e.tourSteps.length > 0) {
      const p = e.tourId ?? `custom-tour-${Date.now()}`;
      this.registerTour(p, e.tourSteps), this.startTour(p, 0);
      return;
    }
    if (s === "help:requested") {
      this.requestHelp(e.context, e.targetSelector);
      return;
    }
    if (s === "page:changed") {
      const p = e.context ?? "accueil", u = (w = this.config.pages) == null ? void 0 : w[p];
      if (this.recordLog(s, p, `Navigation vers « ${(u == null ? void 0 : u.title) ?? p} »`), this.state = {
        ...this.state,
        currentPage: p
      }, u && !this.state.tourActive && E.canIntervene(
        t,
        this.state.adaptive,
        "navigation",
        e.severity ?? "low",
        this.lastSpontaneousAt
      )) {
        this.offerGuidance(
          {
            id: S("nav"),
            kind: "navigation",
            title: u.title,
            message: this.state.adaptive.detailLevel === 1 || !u.nextHint ? u.summary : `${u.summary} ${u.nextHint}`,
            targetSelector: e.targetSelector ?? u.targetSelector,
            severity: "low",
            showArrow: !1,
            dismissLabel: this.messages.closeLabel
          },
          "assistance",
          !0
        );
        return;
      }
      t !== "silencieux" && !this.state.tourActive && (this.state = { ...this.state, emotion: "repos" }), this.emitState();
      return;
    }
    if (s === "user:idle") {
      const p = e.context ?? this.state.currentPage, u = !!this.idleNotifiedPages[p];
      if (this.recordLog(s, p, `Inactivité détectée sur « ${p} »`), u) {
        t !== "silencieux" && this.state.emotion !== "sommeil" && (this.state = { ...this.state, emotion: "sommeil" }, this.emitState());
        return;
      }
      if (E.canIntervene(
        t,
        this.state.adaptive,
        "idle",
        e.severity ?? "low",
        this.lastSpontaneousAt
      )) {
        this.idleNotifiedPages[p] = !0;
        const v = (c = this.config.pages) == null ? void 0 : c[p];
        this.offerGuidance(
          {
            id: S("idle"),
            kind: "idle",
            title: this.messages.idleTitle,
            message: e.message ?? this.messages.idleMessage,
            detail: e.detail ?? (v == null ? void 0 : v.nextHint),
            targetSelector: e.targetSelector ?? (v == null ? void 0 : v.targetSelector),
            severity: "low",
            showArrow: !!(e.targetSelector ?? (v == null ? void 0 : v.targetSelector)),
            actionLabel: e.targetSelector ?? (v == null ? void 0 : v.targetSelector) ? this.messages.idleAction : void 0,
            dismissLabel: this.messages.idleDismiss
          },
          "attente",
          !0
        );
        return;
      }
      t !== "silencieux" && (this.state = { ...this.state, emotion: "sommeil" }), this.emitState();
      return;
    }
    if (s === "user:active") {
      this.state.emotion === "sommeil" && t !== "silencieux" && (this.state = { ...this.state, emotion: "repos" }, this.emitState());
      return;
    }
    if (s === "form:error" || s === "field:required" || s === "validation:error" || s === "activity:error" || s.endsWith(":error") || s.endsWith(":incorrect")) {
      const p = `${s}:${e.fieldId ?? e.context ?? "global"}`, u = e.attempt ?? (this.errorStreaks[p] ?? 0) + 1;
      this.errorStreaks[p] = u;
      const v = e.fieldLabel ?? e.fieldId ?? e.context ?? "Champ";
      this.recordLog(s, e.context, `Erreur sur « ${v} » (essai ${u})`);
      const k = e.severity ?? (u >= 2 ? "high" : "medium");
      if (!E.canIntervene(
        t,
        this.state.adaptive,
        "error",
        k,
        this.lastSpontaneousAt
      )) {
        this.emitState();
        return;
      }
      const b = this.findMatchingRule(e, u);
      let $ = this.pickProgressiveHint(
        (b == null ? void 0 : b.hints) ?? e.hints,
        u
      ) ?? e.message;
      $ || (s === "field:required" || e.errorType === "valueMissing" ? $ = A(this.messages.requiredFieldHint, { field: v }) : $ = A(this.messages.invalidFieldHint, { field: v }));
      const N = (b == null ? void 0 : b.title) ?? (u >= 2 ? `${v} (indice ${u})` : v);
      this.offerGuidance(
        {
          id: S("err"),
          kind: u >= 2 ? "hint" : "error",
          title: N,
          message: $,
          detail: e.detail ?? (b == null ? void 0 : b.detail),
          targetSelector: e.targetSelector ?? (b == null ? void 0 : b.targetSelector),
          severity: k,
          showArrow: !!(e.targetSelector ?? (b == null ? void 0 : b.targetSelector)),
          dismissLabel: this.messages.closeLabel
        },
        (b == null ? void 0 : b.emotion) ?? (u >= 2 ? "reflexion" : "erreur"),
        !0
      );
      return;
    }
    if (s === "form:success" || s === "task:completed" || s === "activity:success" || s.endsWith(":success") || s.endsWith(":completed") || s.endsWith(":correct")) {
      const p = Object.keys(this.errorStreaks).length > 0;
      e.fieldId ? Object.keys(this.errorStreaks).forEach((b) => {
        b.endsWith(`:${e.fieldId}`) && delete this.errorStreaks[b];
      }) : this.errorStreaks = {};
      const u = e.context ?? e.fieldId, v = u && !this.state.metrics.completedTasks.includes(u) ? [...this.state.metrics.completedTasks, u] : this.state.metrics.completedTasks;
      this.recordLog(s, e.context, e.message ?? `Réussite : ${u ?? s}`), this.state = {
        ...this.state,
        metrics: {
          ...this.state.metrics,
          errorsCorrected: this.state.metrics.errorsCorrected + (p ? 1 : 0),
          completedTasks: v
        }
      };
      const k = this.findMatchingRule(e, 1);
      if (E.canIntervene(
        t,
        this.state.adaptive,
        "success",
        e.severity ?? "medium",
        this.lastSpontaneousAt
      )) {
        this.offerGuidance(
          {
            id: S("ok"),
            kind: "success",
            title: (k == null ? void 0 : k.title) ?? this.messages.successTitle,
            message: e.message ?? (k == null ? void 0 : k.successMessage) ?? this.messages.successMessage,
            detail: e.detail,
            targetSelector: e.targetSelector,
            severity: "medium",
            showArrow: !1,
            dismissLabel: this.messages.closeLabel
          },
          "reussite",
          !0
        );
        return;
      }
      this.emitState();
      return;
    }
    const a = `custom:${s}:${e.context ?? e.fieldId ?? "default"}`, g = e.attempt ?? (this.errorStreaks[a] ?? 0) + 1;
    this.errorStreaks[a] = g;
    const r = this.findMatchingRule(e, g), f = this.pickProgressiveHint(
      (r == null ? void 0 : r.hints) ?? e.hints,
      g
    ) ?? e.message;
    if (this.recordLog(s, e.context, f ?? `Événement personnalisé : ${s}`), !f) {
      this.emitState();
      return;
    }
    const m = e.severity ?? (r == null ? void 0 : r.severity) ?? "medium", x = !!r;
    if (!E.canIntervene(
      t,
      this.state.adaptive,
      "custom",
      x && m === "medium" ? "high" : m,
      this.lastSpontaneousAt
    )) {
      this.emitState();
      return;
    }
    this.offerGuidance(
      {
        id: S("custom"),
        kind: "custom",
        title: (r == null ? void 0 : r.title) ?? e.fieldLabel ?? this.messages.helpTitle,
        message: f,
        detail: e.detail ?? (r == null ? void 0 : r.detail),
        targetSelector: e.targetSelector ?? (r == null ? void 0 : r.targetSelector),
        severity: m,
        showArrow: !!(e.targetSelector ?? (r == null ? void 0 : r.targetSelector)),
        dismissLabel: this.messages.closeLabel
      },
      (r == null ? void 0 : r.emotion) ?? "assistance",
      !0
    );
  }
  findMatchingRule(e, t) {
    return this.rules.find((s) => {
      const i = s.match;
      return !(i.eventType && i.eventType !== e.type || i.context && i.context !== e.context || i.fieldId && i.fieldId !== e.fieldId || i.errorType && i.errorType !== e.errorType || i.minAttempt !== void 0 && t < i.minAttempt);
    });
  }
  pickProgressiveHint(e, t) {
    if (!e || e.length === 0) return;
    const s = Math.min(e.length - 1, Math.max(0, t - 1));
    return e[s];
  }
  offerGuidance(e, t, s) {
    const i = this.state.preferences.mode;
    i === "desactive" || i === "silencieux" || (this.lastSpontaneousAt = s ? Date.now() : this.lastSpontaneousAt, this.state = {
      ...this.state,
      emotion: t,
      guidance: e,
      metrics: {
        ...this.state.metrics,
        assistanceOffered: this.state.metrics.assistanceOffered + 1
      }
    }, this.emitState());
  }
  recordLog(e, t, s) {
    var o, a;
    const i = {
      id: S("log"),
      type: e,
      context: t,
      summary: s,
      timestamp: Date.now()
    };
    (a = (o = this.config).onEvent) == null || a.call(o, i), this.state = {
      ...this.state,
      metrics: {
        ...this.state.metrics,
        eventLog: [i, ...this.state.metrics.eventLog].slice(0, 30)
      }
    };
  }
}
class V {
  constructor() {
    h(this, "audioCtx", null);
  }
  playTone(e, t) {
    if (!t || typeof window > "u") return;
    const s = window.AudioContext || window.webkitAudioContext;
    if (s)
      try {
        this.audioCtx || (this.audioCtx = new s()), this.audioCtx.state === "suspended" && this.audioCtx.resume();
        const i = this.audioCtx.currentTime, o = this.audioCtx.createOscillator(), a = this.audioCtx.createGain(), g = {
          accueil: [523.25, 659.25],
          repos: [440, 440],
          reflexion: [392, 440],
          assistance: [587.33, 783.99],
          erreur: [349.23, 293.66],
          reussite: [523.25, 783.99],
          attente: [440, 493.88],
          sommeil: [293.66, 261.63],
          silence: [0, 0]
        }, [r, d] = g[e] ?? [440, 440];
        if (r === 0) return;
        o.type = "sine", o.frequency.setValueAtTime(r, i), o.frequency.exponentialRampToValueAtTime(d, i + 0.14), a.gain.setValueAtTime(1e-3, i), a.gain.linearRampToValueAtTime(0.04, i + 0.03), a.gain.exponentialRampToValueAtTime(1e-3, i + 0.22), o.connect(a), a.connect(this.audioCtx.destination), o.start(i), o.stop(i + 0.24);
      } catch {
      }
  }
  speak(e, t, s = "fr") {
    if (!(!t || typeof window > "u" || !("speechSynthesis" in window)))
      try {
        window.speechSynthesis.cancel();
        const i = new SpeechSynthesisUtterance(e);
        i.lang = s.toLowerCase().startsWith("en") ? "en-US" : "fr-FR", i.rate = 1.02, i.pitch = 1.05, i.volume = 0.85, window.speechSynthesis.speak(i);
      } catch {
      }
  }
  stopSpeech() {
    if (typeof window < "u" && "speechSynthesis" in window)
      try {
        window.speechSynthesis.cancel();
      } catch {
      }
  }
}
let j = 0;
function Y(n) {
  const { emotion: e, colors: t, sizePx: s, name: i, reducedMotion: o } = n, a = `nsdk-${++j}`, g = e === "sommeil", r = e === "silence", d = e === "reussite", f = e === "erreur", m = e === "reflexion", x = e === "accueil", w = e === "assistance", c = f ? "#F59E0B" : d ? "#10B981" : r ? "#64748B" : t.accent, p = f ? "#FBBF24" : d ? "#34D399" : r ? "#94A3B8" : t.accent, u = m ? { x: 2.8, y: -2.2 } : w ? { x: -2.2, y: 0.5 } : f ? { x: 0, y: 1.5 } : { x: 0, y: 0 }, v = o ? "" : d ? "neo-svg-celebrate" : g ? "neo-svg-sleep" : f ? "neo-svg-error" : m ? "neo-svg-think" : "neo-svg-float", k = g ? `<g stroke="${p}" stroke-width="2.8" stroke-linecap="round" fill="none">
         <path d="M49 64 Q56 70 63 64" />
         <path d="M77 64 Q84 70 91 64" />
       </g>` : d ? `<g stroke="${p}" stroke-width="3.2" stroke-linecap="round" fill="none">
           <path d="M49 66 Q56 56 63 66" />
           <path d="M77 66 Q84 56 91 66" />
         </g>` : r ? `<g stroke="${p}" stroke-width="2.6" stroke-linecap="round" fill="none">
             <line x1="50" y1="64" x2="62" y2="64" />
             <line x1="78" y1="64" x2="90" y2="64" />
           </g>` : `<g class="${o ? "" : "neo-eyes-blink"}">
             ${f ? `<g stroke="${p}" stroke-width="2" stroke-linecap="round" opacity="0.85">
                      <line x1="49" y1="54" x2="60" y2="56.5" />
                      <line x1="91" y1="54" x2="80" y2="56.5" />
                    </g>` : ""}
             ${m ? `<g stroke="${p}" stroke-width="2" stroke-linecap="round" opacity="0.85">
                      <line x1="49" y1="56" x2="61" y2="55" />
                      <line x1="79" y1="53" x2="91" y2="55" />
                    </g>` : ""}
             <circle cx="${56 + u.x}" cy="${64 + u.y}" r="6.8" fill="${p}" />
             <circle cx="${56 + u.x}" cy="${64 + u.y}" r="3.1" fill="#060A18" />
             <circle cx="${58.2 + u.x}" cy="${61.5 + u.y}" r="1.9" fill="#FFFFFF" />
             <circle cx="${84 + u.x}" cy="${64 + u.y}" r="6.8" fill="${p}" />
             <circle cx="${84 + u.x}" cy="${64 + u.y}" r="3.1" fill="#060A18" />
             <circle cx="${86.2 + u.x}" cy="${61.5 + u.y}" r="1.9" fill="#FFFFFF" />
           </g>`, b = x || d ? '<path d="M59 75 Q70 84 81 75" fill="none" stroke="#F8FAFC" stroke-width="2.4" stroke-linecap="round" />' : f ? '<path d="M62 77 Q70 73.5 78 77" fill="none" stroke="#FBBF24" stroke-width="2.2" stroke-linecap="round" />' : m ? '<circle cx="74" cy="76" r="2.2" fill="#F8FAFC" fill-opacity="0.9" />' : g || r ? '<line x1="65" y1="76" x2="75" y2="76" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" />' : '<path d="M63 75.5 Q70 79.5 77 75.5" fill="none" stroke="#F8FAFC" stroke-opacity="0.9" stroke-width="2.2" stroke-linecap="round" />', M = g ? `<g fill="${c}" font-size="11" font-weight="700" class="${o ? "" : "neo-zzz"}">
         <text x="104" y="34">Z</text>
         <text x="114" y="24" font-size="9">z</text>
       </g>` : d && !o ? `<g>
           <circle cx="26" cy="28" r="3" fill="#34D399" class="neo-sparkle" />
           <circle cx="116" cy="30" r="2.8" fill="#FBBF24" class="neo-sparkle neo-sparkle-d2" />
           <circle cx="70" cy="5" r="2.5" fill="#38BDF8" class="neo-sparkle neo-sparkle-d1" />
         </g>` : m && !o ? `<g fill="${c}">
             <circle cx="108" cy="34" r="2.2" class="neo-sparkle" />
             <circle cx="115" cy="26" r="3" class="neo-sparkle neo-sparkle-d1" />
           </g>` : "";
  return `
    <div class="neo-avatar-wrap" style="width:${s}px;height:${s}px;" role="img" aria-label="${i} — ${e}">
      <div class="neo-avatar-halo" style="background:radial-gradient(circle, ${c}66 0%, ${t.primary}33 55%, transparent 75%);opacity:${g || r ? "0.2" : "0.45"}"></div>
      <svg viewBox="0 0 140 140" class="neo-svg ${v}" overflow="visible">
        <defs>
          <linearGradient id="bodyGrad-${a}" x1="20" y1="15" x2="120" y2="125" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${t.primary}" />
            <stop offset="55%" stop-color="${t.secondary}" />
            <stop offset="100%" stop-color="${t.primary}" stop-opacity="0.95" />
          </linearGradient>
          <linearGradient id="shellBorder-${a}" x1="25" y1="15" x2="115" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85" />
            <stop offset="50%" stop-color="${c}" stop-opacity="0.9" />
            <stop offset="100%" stop-color="${t.primary}" stop-opacity="0.8" />
          </linearGradient>
          <radialGradient id="coreGlow-${a}" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stop-color="${c}" stop-opacity="0.95" />
            <stop offset="100%" stop-color="${t.primary}" stop-opacity="0.1" />
          </radialGradient>
        </defs>

        <ellipse cx="70" cy="78" rx="54" ry="16" fill="none" stroke="${c}" stroke-opacity="${g || r ? 0.16 : 0.35}" stroke-width="1.5" stroke-dasharray="6 6" transform="rotate(-12 70 78)" class="${o || g || r ? "" : "neo-orbit"}" />

        <path d="M42 40 C32 25, 24 26, 28 39 C30 46, 36 50, 42 52" fill="${t.primary}" fill-opacity="0.85" stroke="${c}" stroke-width="1.6" />
        <path d="M98 40 C108 25, 116 26, 112 39 C110 46, 104 50, 98 52" fill="${t.primary}" fill-opacity="0.85" stroke="${c}" stroke-width="1.6" />

        <g>
          <line x1="70" y1="26" x2="70" y2="16" stroke="${c}" stroke-width="2" stroke-linecap="round" />
          <circle cx="70" cy="13" r="4.2" fill="${c}" />
          <circle cx="70" cy="13" r="2" fill="#FFFFFF" fill-opacity="0.85" />
        </g>

        <path d="M70 25 C98 25, 112 43, 111 72 C110 99, 94 117, 70 117 C46 117, 30 99, 29 72 C28 43, 42 25, 70 25 Z"
              fill="url(#bodyGrad-${a})" stroke="url(#shellBorder-${a})" stroke-width="2.4"
              class="${o ? "" : "neo-body-breath"}" />

        <path d="M46 35 C56 29, 82 29, 94 36 C82 34, 58 34, 46 35 Z" fill="#FFFFFF" fill-opacity="0.32" />

        <rect x="39" y="46" width="62" height="36" rx="18" fill="#060A18" stroke="${c}" stroke-opacity="0.55" stroke-width="1.6" />

        ${k}
        ${b}

        <polygon points="70,91 77,98 70,105 63,98" fill="url(#coreGlow-${a})" stroke="${c}" stroke-width="1.4" />

        <circle cx="22" cy="78" r="5.5" fill="${t.primary}" stroke="${c}" stroke-width="1.6" class="${o ? "" : x ? "neo-hand-wave" : "neo-hand-idle"}" />
        <circle cx="118" cy="78" r="5.5" fill="${t.primary}" stroke="${c}" stroke-width="1.6" class="${o ? "" : "neo-hand-idle"}" />

        ${M}
      </svg>
    </div>
  `;
}
const _ = `
:host {
  all: initial;
  font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color-scheme: dark light;
}

*, *::before, *::after {
  box-sizing: border-box;
}

.neo-root {
  position: fixed;
  z-index: 2147483000;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: calc(100vw - 24px);
  pointer-events: none;
  font-size: 14px;
  line-height: 1.45;
}

.neo-root[data-pos="bottom-right"] { bottom: 20px; right: 20px; align-items: flex-end; }
.neo-root[data-pos="bottom-left"]  { bottom: 20px; left: 20px; align-items: flex-start; }
.neo-root[data-pos="top-right"]    { top: 20px; right: 20px; align-items: flex-end; }
.neo-root[data-pos="top-left"]     { top: 20px; left: 20px; align-items: flex-start; }

.neo-root > * {
  pointer-events: auto;
}

.neo-bubble {
  width: min(350px, calc(100vw - 24px));
  border-radius: 18px;
  padding: 16px;
  background: rgba(11, 16, 38, 0.95);
  color: #f8fafc;
  border: 1px solid rgba(45, 212, 191, 0.35);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  box-shadow: 0 22px 50px -12px rgba(0, 0, 0, 0.65);
  animation: neoFadeUp 0.2s ease-out;
}

.neo-root[data-theme="light"] .neo-bubble {
  background: rgba(255, 255, 255, 0.97);
  color: #0b1026;
  border-color: rgba(8, 145, 178, 0.35);
  box-shadow: 0 22px 50px -12px rgba(15, 23, 42, 0.22);
}

.neo-bubble-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.neo-bubble-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.neo-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.neo-bubble-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.neo-icon-btn {
  appearance: none;
  background: transparent;
  border: none;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.neo-icon-btn:hover {
  opacity: 1;
  background: rgba(148, 163, 184, 0.16);
}

.neo-bubble-msg {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  opacity: 0.92;
}

.neo-bubble-detail {
  margin: 8px 0 0;
  padding: 7px 10px;
  border-radius: 10px;
  font-size: 12px;
  background: rgba(6, 182, 212, 0.12);
  border: 1px solid rgba(45, 212, 191, 0.25);
}

.neo-progress-wrap {
  margin-top: 10px;
}

.neo-progress-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  opacity: 0.8;
  margin-bottom: 4px;
}

.neo-progress-track {
  height: 6px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.25);
  overflow: hidden;
}

.neo-progress-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.25s ease;
}

.neo-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.neo-tour-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}

.neo-tour-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.neo-btn-ghost {
  appearance: none;
  background: transparent;
  color: inherit;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 10px;
  padding: 6px 11px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.neo-btn-ghost:hover:not(:disabled) {
  background: rgba(148, 163, 184, 0.15);
}

.neo-btn-ghost:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.neo-btn-primary {
  appearance: none;
  border: none;
  color: #ffffff;
  border-radius: 10px;
  padding: 7px 13px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 6px 16px -4px rgba(124, 58, 237, 0.45);
}

.neo-btn-primary:hover {
  filter: brightness(1.07);
}

.neo-dock {
  display: flex;
  align-items: center;
  gap: 10px;
}

.neo-root[data-pos="bottom-left"] .neo-dock,
.neo-root[data-pos="top-left"] .neo-dock {
  flex-direction: row-reverse;
}

.neo-root[data-pos="top-right"] .neo-bubble,
.neo-root[data-pos="top-left"] .neo-bubble {
  order: 2;
}

.neo-root[data-pos="top-right"] .neo-dock,
.neo-root[data-pos="top-left"] .neo-dock {
  order: 1;
}

.neo-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px;
  border-radius: 16px;
  background: rgba(11, 16, 38, 0.9);
  color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.25);
  box-shadow: 0 12px 30px -8px rgba(0, 0, 0, 0.5);
}

.neo-root[data-theme="light"] .neo-toolbar {
  background: rgba(255, 255, 255, 0.95);
  color: #0b1026;
}

.neo-mascot-wrap {
  position: relative;
}

.neo-mascot-btn {
  appearance: none;
  background: transparent;
  border: none;
  padding: 4px;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  transition: transform 0.2s ease;
}

.neo-mascot-btn:hover {
  transform: scale(1.05);
}

.neo-menu-trigger {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 1px solid rgba(45, 212, 191, 0.4);
  background: rgba(11, 16, 38, 0.92);
  color: #2dd4bf;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}

.neo-root[data-theme="light"] .neo-menu-trigger {
  background: #ffffff;
  color: #0891b2;
}

.neo-reshow-pill {
  appearance: none;
  border: none;
  border-radius: 999px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  color: #ffffff;
  background: linear-gradient(135deg, #7c3aed, #06b6d4);
  cursor: pointer;
  box-shadow: 0 10px 25px -8px rgba(124, 58, 237, 0.55);
}

.neo-settings-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483050;
  background: rgba(2, 6, 23, 0.58);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: flex-end;
  pointer-events: auto;
}

.neo-settings-panel {
  width: min(380px, 100vw);
  height: 100%;
  overflow-y: auto;
  padding: 20px;
  background: #0b1026;
  color: #f8fafc;
  border-left: 1px solid rgba(148, 163, 184, 0.2);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.neo-root[data-theme="light"] .neo-settings-panel {
  background: #ffffff;
  color: #0b1026;
}

.neo-setting-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.neo-setting-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.72;
}

.neo-choice-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.neo-choice-btn {
  appearance: none;
  background: transparent;
  color: inherit;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 10px;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.neo-choice-btn[aria-pressed="true"] {
  border-color: #2dd4bf;
  background: rgba(6, 182, 212, 0.14);
}

/* Animations SVG NÉO */
.neo-avatar-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}

.neo-avatar-halo {
  position: absolute;
  inset: 4px;
  border-radius: 999px;
  filter: blur(14px);
  pointer-events: none;
}

.neo-svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 10px 18px rgba(6, 182, 212, 0.22));
}

.neo-svg-float { animation: neoFloat 3.4s ease-in-out infinite; }
.neo-svg-sleep { animation: neoSleep 4.5s ease-in-out infinite; }
.neo-svg-celebrate { animation: neoCelebrate 1.3s ease-in-out infinite; }
.neo-svg-error { transform: rotate(-4deg); }
.neo-svg-think { transform: rotate(3deg); }

.neo-body-breath { transform-origin: 70px 75px; animation: neoBreath 3.2s ease-in-out infinite; }
.neo-eyes-blink { transform-origin: 70px 64px; animation: neoBlink 4.2s ease-in-out infinite; }
.neo-orbit { animation: neoOrbit 4s linear infinite; }
.neo-hand-wave { transform-origin: 22px 78px; animation: neoWave 1.2s ease-in-out infinite; }
.neo-hand-idle { animation: neoHandIdle 2.8s ease-in-out infinite; }
.neo-zzz { animation: neoZzz 2.8s ease-in-out infinite; }
.neo-sparkle { animation: neoSparkle 1.2s ease-in-out infinite; }
.neo-sparkle-d1 { animation-delay: 0.2s; }
.neo-sparkle-d2 { animation-delay: 0.4s; }

/* Flèche de guidage dans le Shadow DOM */
.neo-arrow-overlay {
  position: fixed;
  z-index: 2147482999;
  pointer-events: none;
  animation: neoArrowBounce 1.2s ease-in-out infinite;
  filter: drop-shadow(0 4px 12px rgba(45, 212, 191, 0.7));
}

@keyframes neoFadeUp { from { opacity: 0; transform: translateY(8px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes neoFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes neoSleep { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
@keyframes neoCelebrate { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-9px) scale(1.05); } }
@keyframes neoBreath { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(0.985, 1.022); } }
@keyframes neoBlink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.08); } }
@keyframes neoOrbit { to { stroke-dashoffset: -24; } }
@keyframes neoWave { 0%, 100% { transform: translateY(-2px); } 50% { transform: translateY(-14px); } }
@keyframes neoHandIdle { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
@keyframes neoZzz { 0%, 100% { opacity: 0.35; transform: translateY(0); } 50% { opacity: 0.95; transform: translateY(-6px); } }
@keyframes neoSparkle { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
@keyframes neoArrowBounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(6px); } }

@media (prefers-reduced-motion: reduce) {
  .neo-svg-float, .neo-svg-sleep, .neo-svg-celebrate, .neo-body-breath,
  .neo-eyes-blink, .neo-orbit, .neo-hand-wave, .neo-hand-idle,
  .neo-zzz, .neo-sparkle, .neo-arrow-overlay {
    animation: none !important;
  }
}
`, C = "neo-sdk-host-highlight-style", Q = `
.neo-sdk-target-highlight {
  outline: 2px solid #2dd4bf !important;
  outline-offset: 4px !important;
  border-radius: 0.75rem;
  box-shadow: 0 0 0 4px rgba(45, 212, 191, 0.25), 0 0 22px rgba(124, 58, 237, 0.3) !important;
  transition: outline 0.2s ease, box-shadow 0.2s ease;
}
`, U = {
  petite: 76,
  normale: 100,
  grande: 124
};
function y(n) {
  return n.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
class q {
  constructor(e, t) {
    h(this, "hostEl");
    h(this, "shadow");
    h(this, "rootEl");
    h(this, "arrowEl");
    h(this, "settingsEl");
    h(this, "engine");
    h(this, "audio", new V());
    h(this, "unsubscribe", null);
    h(this, "highlightedEl", null);
    h(this, "showQuickMenu", !1);
    h(this, "showSettings", !1);
    h(this, "lastGuidanceId", null);
    h(this, "dragOffset", { x: 0, y: 0 });
    h(this, "cleanupWindowListeners", []);
    this.engine = e, this.ensureHostHighlightStyle(), t ? this.hostEl = t : (this.hostEl = document.createElement("div"), this.hostEl.setAttribute("data-neo-sdk-host", "true"), document.body.appendChild(this.hostEl)), this.shadow = this.hostEl.shadowRoot ?? this.hostEl.attachShadow({ mode: "open" });
    const s = document.createElement("style");
    s.textContent = _, this.rootEl = document.createElement("div"), this.rootEl.className = "neo-root", this.arrowEl = document.createElement("div"), this.arrowEl.className = "neo-arrow-overlay", this.arrowEl.setAttribute("aria-hidden", "true"), this.arrowEl.style.display = "none", this.settingsEl = document.createElement("div"), this.shadow.replaceChildren(s, this.arrowEl, this.rootEl, this.settingsEl);
    const i = () => this.updateTargetHighlight(this.engine.getState());
    window.addEventListener("scroll", i, { passive: !0 }), window.addEventListener("resize", i), this.cleanupWindowListeners.push(() => {
      window.removeEventListener("scroll", i), window.removeEventListener("resize", i);
    }), this.unsubscribe = this.engine.subscribe((o) => this.render(o));
  }
  ensureHostHighlightStyle() {
    if (typeof document > "u" || document.getElementById(C)) return;
    const e = document.createElement("style");
    e.id = C, e.textContent = Q, document.head.appendChild(e);
  }
  openSettings() {
    this.showSettings = !0, this.render(this.engine.getState());
  }
  closeSettings() {
    this.showSettings = !1, this.render(this.engine.getState());
  }
  destroy() {
    var e;
    (e = this.unsubscribe) == null || e.call(this), this.unsubscribe = null, this.audio.stopSpeech(), this.clearTargetHighlight(), this.cleanupWindowListeners.forEach((t) => t()), this.cleanupWindowListeners = [], this.hostEl.tagName.includes("-") ? this.shadow.replaceChildren() : this.hostEl.remove();
  }
  clearTargetHighlight() {
    this.highlightedEl && (this.highlightedEl.classList.remove("neo-sdk-target-highlight"), this.highlightedEl = null), this.arrowEl.style.display = "none";
  }
  updateTargetHighlight(e) {
    const t = e.guidance, s = e.preferences.mode;
    if (!t || !t.targetSelector || s === "desactive" || s === "silencieux") {
      this.clearTargetHighlight();
      return;
    }
    const i = document.querySelector(t.targetSelector);
    if (!i) {
      this.clearTargetHighlight();
      return;
    }
    if (this.highlightedEl && this.highlightedEl !== i && this.highlightedEl.classList.remove("neo-sdk-target-highlight"), this.highlightedEl = i, i.classList.add("neo-sdk-target-highlight"), !t.showArrow) {
      this.arrowEl.style.display = "none";
      return;
    }
    const o = i.getBoundingClientRect(), a = o.top > 72, g = Math.min(Math.max(o.left + o.width / 2 - 18, 12), window.innerWidth - 48), r = a ? o.top - 44 : o.bottom + 10;
    this.arrowEl.style.display = "block", this.arrowEl.style.left = `${g}px`, this.arrowEl.style.top = `${r}px`, this.arrowEl.innerHTML = `
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" style="transform:${a ? "none" : "rotate(180deg)"}">
        <path d="M18 4V29M18 29L8 19M18 29L28 19" stroke="${y(e.preferences.colors.accent)}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `;
  }
  render(e) {
    const t = e.preferences, s = this.engine.getMessages();
    if (this.rootEl.setAttribute("data-pos", t.position), this.rootEl.setAttribute("data-theme", t.theme), this.rootEl.style.transform = `translate(${this.dragOffset.x}px, ${this.dragOffset.y}px)`, e.guidance && e.guidance.id !== this.lastGuidanceId ? (this.lastGuidanceId = e.guidance.id, this.audio.playTone(e.emotion, t.soundEnabled), this.audio.speak(
      `${e.guidance.title}. ${e.guidance.message}`,
      t.voiceEnabled,
      this.engine.getConfig().lang ?? "fr"
    )) : e.guidance || (this.lastGuidanceId = null), this.updateTargetHighlight(e), window.setTimeout(() => this.updateTargetHighlight(this.engine.getState()), 260), t.mode === "desactive") {
      const f = y(s.reShowLabel.replace("{name}", t.name));
      this.rootEl.innerHTML = `
        <button type="button" class="neo-reshow-pill" data-neo-action="reshow" aria-label="${f}">
          👁 ${f}
        </button>
      `, this.bindRootEvents(e), this.renderSettingsPanel(e);
      return;
    }
    const i = e.guidance, o = U[t.size], a = `linear-gradient(135deg, ${y(t.colors.primary)}, ${y(t.colors.accent)})`;
    let g = "";
    if (i) {
      const f = i.kind === "tour" && i.tourMeta, m = f ? Math.round((i.tourMeta.stepIndex + 1) / i.tourMeta.totalSteps * 100) : 0;
      g = `
        <div class="neo-bubble" role="status" aria-live="polite">
          <div class="neo-bubble-head">
            <div class="neo-bubble-title-wrap">
              <span class="neo-dot" style="background:${y(t.colors.accent)}"></span>
              <h3 class="neo-bubble-title">${y(i.title)}</h3>
            </div>
            <div>
              ${t.voiceEnabled ? '<button type="button" class="neo-icon-btn" data-neo-action="speak" aria-label="Lire à voix haute" title="Lire à voix haute">🔊</button>' : ""}
              <button type="button" class="neo-icon-btn" data-neo-action="close" aria-label="${y(s.closeLabel)}" title="${y(s.closeLabel)}">✕</button>
            </div>
          </div>
          <p class="neo-bubble-msg">${y(i.message)}</p>
          ${i.detail ? `<p class="neo-bubble-detail">${y(i.detail)}</p>` : ""}
          ${f ? `<div class="neo-progress-wrap">
                   <div class="neo-progress-meta">
                     <span>${y(s.tourProgressLabel)}</span>
                     <span>${i.tourMeta.stepIndex + 1} / ${i.tourMeta.totalSteps}</span>
                   </div>
                   <div class="neo-progress-track" role="progressbar" aria-valuenow="${i.tourMeta.stepIndex + 1}" aria-valuemin="1" aria-valuemax="${i.tourMeta.totalSteps}">
                     <div class="neo-progress-fill" style="width:${m}%;background:${a}"></div>
                   </div>
                 </div>
                 <div class="neo-tour-actions">
                   <button type="button" class="neo-btn-ghost" data-neo-action="tour-quit">${y(s.tourQuit)}</button>
                   <div class="neo-tour-right">
                     <button type="button" class="neo-btn-ghost" data-neo-action="tour-prev" ${i.tourMeta.stepIndex === 0 ? "disabled" : ""}>← ${y(s.tourPrev)}</button>
                     ${i.tourMeta.stepIndex === i.tourMeta.totalSteps - 1 ? `<button type="button" class="neo-btn-ghost" data-neo-action="tour-restart">${y(s.tourRestart)}</button>` : ""}
                     <button type="button" class="neo-btn-primary" style="background:${a}" data-neo-action="tour-next">${y(i.actionLabel ?? s.tourNext)}</button>
                   </div>
                 </div>` : `<div class="neo-actions">
                   ${i.dismissLabel ? `<button type="button" class="neo-btn-ghost" data-neo-action="dismiss">${y(i.dismissLabel)}</button>` : ""}
                   ${i.actionLabel ? `<button type="button" class="neo-btn-primary" style="background:${a}" data-neo-action="accept">${y(i.actionLabel)}</button>` : ""}
                 </div>`}
        </div>
      `;
    }
    const r = this.showQuickMenu ? `<div class="neo-toolbar" role="toolbar" aria-label="Options rapides">
           <button type="button" class="neo-icon-btn" data-neo-action="help" title="Aide" aria-label="Demander de l'aide">❓</button>
           <button type="button" class="neo-icon-btn" data-neo-action="move" title="Déplacer" aria-label="Déplacer la mascotte">✥</button>
           <button type="button" class="neo-icon-btn" data-neo-action="silent" title="Mode silencieux" aria-label="Mode silencieux">${t.mode === "silencieux" ? "🔇" : "🔔"}</button>
           <button type="button" class="neo-icon-btn" data-neo-action="settings" title="Paramètres" aria-label="Ouvrir les paramètres">⚙️</button>
           <button type="button" class="neo-icon-btn" data-neo-action="hide" title="Masquer" aria-label="Masquer la mascotte">👁‍🗨</button>
         </div>` : "", d = Y({
      emotion: e.emotion,
      colors: t.colors,
      sizePx: o,
      name: t.name,
      reducedMotion: t.reducedMotion
    });
    this.rootEl.innerHTML = `
      ${g}
      <div class="neo-dock">
        ${r}
        <div class="neo-mascot-wrap">
          <button type="button" class="neo-mascot-btn" data-neo-action="mascot-click" aria-label="Solliciter ${y(t.name)}" title="${y(t.name)} — Cliquer pour obtenir de l'aide">
            ${d}
          </button>
          <button type="button" class="neo-menu-trigger" data-neo-action="toggle-menu" aria-expanded="${this.showQuickMenu}" aria-label="Menu rapide">⚙</button>
        </div>
      </div>
    `, this.bindRootEvents(e), this.renderSettingsPanel(e);
  }
  renderSettingsPanel(e) {
    var g, r, d, f, m, x, w;
    if (!this.showSettings) {
      this.settingsEl.innerHTML = "";
      return;
    }
    const t = e.preferences, s = this.engine.getMessages(), i = [
      { id: "proactif", label: "Proactif" },
      { id: "discret", label: "Discret" },
      { id: "manuel", label: "Manuel" },
      { id: "silencieux", label: "Silencieux" },
      { id: "desactive", label: "Désactivé" }
    ], o = [
      { id: "bottom-right", label: "Bas droite" },
      { id: "bottom-left", label: "Bas gauche" },
      { id: "top-right", label: "Haut droite" },
      { id: "top-left", label: "Haut gauche" }
    ], a = [
      { id: "petite", label: "Petite" },
      { id: "normale", label: "Normale" },
      { id: "grande", label: "Grande" }
    ];
    this.settingsEl.innerHTML = `
      <div class="neo-settings-backdrop" data-neo-action="close-settings-bg">
        <div class="neo-settings-panel" role="dialog" aria-modal="true" aria-label="${y(s.settingsTitle.replace("{name}", t.name))}">
          <div class="neo-bubble-head">
            <h2 class="neo-bubble-title" style="font-size:16px;">${y(s.settingsTitle.replace("{name}", t.name))}</h2>
            <button type="button" class="neo-icon-btn" data-neo-action="close-settings" aria-label="${y(s.closeLabel)}">✕</button>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Mode d’intervention</span>
            <div class="neo-choice-grid">
              ${i.map(
      (c) => `<button type="button" class="neo-choice-btn" data-neo-mode="${c.id}" aria-pressed="${t.mode === c.id}">${c.label}</button>`
    ).join("")}
            </div>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Position</span>
            <div class="neo-choice-grid">
              ${o.map(
      (c) => `<button type="button" class="neo-choice-btn" data-neo-pos-set="${c.id}" aria-pressed="${t.position === c.id}">${c.label}</button>`
    ).join("")}
            </div>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Taille</span>
            <div class="neo-choice-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">
              ${a.map(
      (c) => `<button type="button" class="neo-choice-btn" data-neo-size="${c.id}" aria-pressed="${t.size === c.id}">${c.label}</button>`
    ).join("")}
            </div>
          </div>

          <div class="neo-setting-group">
            <span class="neo-setting-label">Accessibilité & Thème</span>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-theme" aria-pressed="${t.theme === "dark"}">Thème : ${t.theme === "dark" ? "Sombre" : "Clair"}</button>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-sound" aria-pressed="${t.soundEnabled}">Sons discrets : ${t.soundEnabled ? "Activés" : "Désactivés"}</button>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-voice" aria-pressed="${t.voiceEnabled}">Lecture vocale : ${t.voiceEnabled ? "Activée" : "Désactivée"}</button>
            <button type="button" class="neo-choice-btn" data-neo-action="toggle-motion" aria-pressed="${t.reducedMotion}">Réduire les animations : ${t.reducedMotion ? "Oui" : "Non"}</button>
          </div>

          <button type="button" class="neo-btn-ghost" data-neo-action="reset-prefs">Réinitialiser les préférences</button>
        </div>
      </div>
    `, this.settingsEl.querySelectorAll("[data-neo-mode]").forEach((c) => {
      c.addEventListener("click", () => {
        const p = c.getAttribute("data-neo-mode");
        this.engine.updatePreferences({ mode: p });
      });
    }), this.settingsEl.querySelectorAll("[data-neo-pos-set]").forEach((c) => {
      c.addEventListener("click", () => {
        const p = c.getAttribute("data-neo-pos-set");
        this.dragOffset = { x: 0, y: 0 }, this.engine.updatePreferences({ position: p });
      });
    }), this.settingsEl.querySelectorAll("[data-neo-size]").forEach((c) => {
      c.addEventListener("click", () => {
        const p = c.getAttribute("data-neo-size");
        this.engine.updatePreferences({ size: p });
      });
    }), (g = this.settingsEl.querySelector('[data-neo-action="close-settings"]')) == null || g.addEventListener("click", () => this.closeSettings()), (r = this.settingsEl.querySelector('[data-neo-action="close-settings-bg"]')) == null || r.addEventListener("click", (c) => {
      c.target === c.currentTarget && this.closeSettings();
    }), (d = this.settingsEl.querySelector('[data-neo-action="toggle-theme"]')) == null || d.addEventListener("click", () => {
      this.engine.updatePreferences({ theme: t.theme === "dark" ? "light" : "dark" });
    }), (f = this.settingsEl.querySelector('[data-neo-action="toggle-sound"]')) == null || f.addEventListener("click", () => {
      this.engine.updatePreferences({ soundEnabled: !t.soundEnabled });
    }), (m = this.settingsEl.querySelector('[data-neo-action="toggle-voice"]')) == null || m.addEventListener("click", () => {
      this.engine.updatePreferences({ voiceEnabled: !t.voiceEnabled });
    }), (x = this.settingsEl.querySelector('[data-neo-action="toggle-motion"]')) == null || x.addEventListener("click", () => {
      this.engine.updatePreferences({ reducedMotion: !t.reducedMotion });
    }), (w = this.settingsEl.querySelector('[data-neo-action="reset-prefs"]')) == null || w.addEventListener("click", () => {
      this.engine.resetPreferences();
    });
  }
  bindRootEvents(e) {
    const t = (s, i) => {
      var o;
      (o = this.rootEl.querySelector(`[data-neo-action="${s}"]`)) == null || o.addEventListener("click", i);
    };
    t("reshow", () => this.engine.updatePreferences({ mode: "proactif" })), t("mascot-click", () => this.engine.requestHelp()), t("help", () => this.engine.requestHelp()), t("toggle-menu", () => {
      this.showQuickMenu = !this.showQuickMenu, this.render(this.engine.getState());
    }), t("move", () => {
      const s = ["bottom-right", "bottom-left", "top-left", "top-right"], i = s.indexOf(e.preferences.position);
      this.dragOffset = { x: 0, y: 0 }, this.engine.updatePreferences({ position: s[(i + 1) % s.length] });
    }), t("silent", () => {
      const s = e.preferences.mode === "silencieux" ? "proactif" : "silencieux";
      this.engine.updatePreferences({ mode: s });
    }), t("settings", () => this.openSettings()), t("hide", () => this.engine.updatePreferences({ mode: "desactive" })), t("close", () => this.engine.dismissGuidance(!1)), t("dismiss", () => {
      var i;
      const s = (i = e.guidance) == null ? void 0 : i.kind;
      this.engine.dismissGuidance(
        s === "welcome" || s === "idle" || s === "navigation"
      );
    }), t("accept", () => {
      var i, o;
      const s = (i = e.guidance) == null ? void 0 : i.targetSelector;
      if (this.engine.acceptGuidance(), s) {
        const a = document.querySelector(s);
        a == null || a.scrollIntoView({ behavior: e.preferences.reducedMotion ? "auto" : "smooth", block: "center" }), (o = a == null ? void 0 : a.focus) == null || o.call(a);
      }
    }), t("speak", () => {
      e.guidance && this.audio.speak(
        `${e.guidance.title}. ${e.guidance.message}`,
        !0,
        this.engine.getConfig().lang ?? "fr"
      );
    }), t("tour-next", () => this.engine.nextTourStep()), t("tour-prev", () => this.engine.prevTourStep()), t("tour-quit", () => this.engine.quitTour(!1)), t("tour-restart", () => this.engine.startTour(e.tourId ?? "default", 0));
  }
}
const K = [
  "name",
  "lang",
  "topic",
  "theme",
  "mode",
  "position",
  "size",
  "primary-color",
  "accent-color",
  "auto-observe"
];
class Z extends HTMLElement {
  constructor() {
    super(...arguments);
    h(this, "engine", null);
    h(this, "observer", null);
    h(this, "widget", null);
  }
  static get observedAttributes() {
    return K;
  }
  connectedCallback() {
    if (this.engine) return;
    const t = {
      name: this.getAttribute("name") ?? void 0,
      lang: this.getAttribute("lang") ?? "fr",
      topic: this.getAttribute("topic") ?? void 0,
      theme: this.getAttribute("theme") ?? void 0,
      mode: this.getAttribute("mode") ?? void 0,
      position: this.getAttribute("position") ?? void 0,
      size: this.getAttribute("size") ?? void 0,
      autoObserveDom: this.getAttribute("auto-observe") !== "false",
      colors: {
        ...this.getAttribute("primary-color") ? { primary: this.getAttribute("primary-color") } : {},
        ...this.getAttribute("accent-color") ? { accent: this.getAttribute("accent-color") } : {}
      }
    };
    this.engine = new P(t), this.widget = new q(this.engine, this), t.autoObserveDom && (this.observer = new I(this.engine), this.observer.start()), this.engine.triggerFirstVisitWelcome();
  }
  attributeChangedCallback(t, s, i) {
    if (!(!this.engine || i === null))
      switch (t) {
        case "name":
          this.engine.configure({ name: i });
          break;
        case "lang":
          this.engine.configure({ lang: i });
          break;
        case "topic":
          this.engine.configure({ topic: i });
          break;
        case "theme":
          this.engine.configure({ theme: i });
          break;
        case "mode":
          this.engine.configure({ mode: i });
          break;
        case "position":
          this.engine.configure({ position: i });
          break;
        case "size":
          this.engine.configure({ size: i });
          break;
        case "primary-color":
          this.engine.configure({ colors: { primary: i } });
          break;
        case "accent-color":
          this.engine.configure({ colors: { accent: i } });
          break;
      }
  }
  disconnectedCallback() {
    var t, s;
    (t = this.observer) == null || t.destroy(), this.observer = null, (s = this.widget) == null || s.destroy(), this.widget = null, this.engine = null;
  }
  emitEvent(t) {
    var s;
    (s = this.engine) == null || s.emit(t);
  }
  startTour(t = "default") {
    var s;
    (s = this.engine) == null || s.startTour(t);
  }
  getEngine() {
    return this.engine;
  }
}
function H(n = "neo-companion") {
  typeof window < "u" && "customElements" in window && (window.customElements.get(n) || window.customElements.define(n, Z));
}
class z {
  constructor(e = {}, t) {
    h(this, "engine");
    h(this, "observer", null);
    h(this, "widget", null);
    h(this, "destroyed", !1);
    this.engine = new P(e), typeof window < "u" && typeof document < "u" && ((t == null ? void 0 : t.mountWidget) !== !1 && (this.widget = new q(this.engine)), e.autoObserveDom !== !1 && (this.observer = new I(this.engine, {
      rootSelector: e.rootSelector,
      sensitiveFieldSelectors: e.sensitiveFieldSelectors
    }), this.observer.start()), this.engine.triggerFirstVisitWelcome());
  }
  configure(e) {
    this.engine.configure(e);
  }
  emit(e) {
    this.destroyed || this.engine.emit(e);
  }
  registerRule(e) {
    this.engine.registerRule(e);
  }
  registerTour(e, t) {
    this.engine.registerTour(e, t);
  }
  startTour(e = "default", t = 0) {
    return this.engine.startTour(e, t);
  }
  nextStep() {
    this.engine.nextTourStep();
  }
  prevStep() {
    this.engine.prevTourStep();
  }
  quitTour() {
    this.engine.quitTour(!1);
  }
  requestHelp(e, t) {
    this.engine.requestHelp(e, t);
  }
  setMode(e) {
    this.engine.updatePreferences({ mode: e });
  }
  setEmotion(e) {
    this.engine.setEmotion(e);
  }
  updatePreferences(e) {
    this.engine.updatePreferences(e);
  }
  resetPreferences() {
    this.engine.resetPreferences();
  }
  openSettings() {
    var e;
    (e = this.widget) == null || e.openSettings();
  }
  closeSettings() {
    var e;
    (e = this.widget) == null || e.closeSettings();
  }
  getState() {
    return this.engine.getState();
  }
  subscribe(e) {
    return this.engine.subscribe(e);
  }
  destroy() {
    var e, t;
    this.destroyed || (this.destroyed = !0, (e = this.observer) == null || e.destroy(), this.observer = null, (t = this.widget) == null || t.destroy(), this.widget = null);
  }
}
let l = null;
function J(n = {}) {
  return new z(n);
}
function X(n = {}) {
  return l && l.destroy(), l = new z(n), l;
}
function ee() {
  return l;
}
function te() {
  l == null || l.destroy(), l = null;
}
const se = {
  create: J,
  init: X,
  getInstance: ee,
  destroy: te,
  registerWebComponent: H,
  emit: (n) => l == null ? void 0 : l.emit(n),
  configure: (n) => l == null ? void 0 : l.configure(n),
  registerRule: (n) => l == null ? void 0 : l.registerRule(n),
  registerTour: (n, e) => l == null ? void 0 : l.registerTour(n, e),
  startTour: (n = "default", e = 0) => (l == null ? void 0 : l.startTour(n, e)) ?? !1,
  nextStep: () => l == null ? void 0 : l.nextStep(),
  prevStep: () => l == null ? void 0 : l.prevStep(),
  quitTour: () => l == null ? void 0 : l.quitTour(),
  requestHelp: (n, e) => l == null ? void 0 : l.requestHelp(n, e),
  setMode: (n) => l == null ? void 0 : l.setMode(n),
  setEmotion: (n) => l == null ? void 0 : l.setEmotion(n),
  openSettings: () => l == null ? void 0 : l.openSettings(),
  closeSettings: () => l == null ? void 0 : l.closeSettings(),
  getState: () => (l == null ? void 0 : l.getState()) ?? null
};
typeof window < "u" && (H(), window.NeoCompanion = se);
export {
  se as NeoCompanion,
  Z as NeoCompanionElement,
  I as NeoDomObserver,
  z as NeoSDK,
  q as NeoShadowWidget,
  P as UniversalNeoEngine,
  J as createNeo,
  se as default,
  te as destroyNeo,
  ee as getNeoInstance,
  X as initNeo,
  H as registerNeoWebComponent
};
//# sourceMappingURL=neo-sdk.es.js.map
