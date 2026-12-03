/**
 * Feuille de style isolée pour le Shadow DOM de NÉO.
 * Protège l'apparence de NÉO des styles du site hôte et réciproquement.
 */
export const SHADOW_STYLES = `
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
`;

/**
 * Style minimal injecté sur la page hôte uniquement pour la mise en évidence
 * d'un élément ciblé par NÉO (sans modifier la mise en page du site hôte).
 */
export const HOST_HIGHLIGHT_STYLE_ID = 'neo-sdk-host-highlight-style';

export const HOST_HIGHLIGHT_CSS = `
.neo-sdk-target-highlight {
  outline: 2px solid #2dd4bf !important;
  outline-offset: 4px !important;
  border-radius: 0.75rem;
  box-shadow: 0 0 0 4px rgba(45, 212, 191, 0.25), 0 0 22px rgba(124, 58, 237, 0.3) !important;
  transition: outline 0.2s ease, box-shadow 0.2s ease;
}
`;
