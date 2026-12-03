import type { NeoColors, NeoEmotion } from '../types';

let svgCounter = 0;

/**
 * Génère le SVG original de la mascotte NÉO (identique visuellement au compagnon CESI)
 * sans dépendance à React ni Framer Motion pour le bundle universel autonome.
 */
export function renderNeoMascotSvg(options: {
  emotion: NeoEmotion;
  colors: NeoColors;
  sizePx: number;
  name: string;
  reducedMotion: boolean;
}): string {
  const { emotion, colors, sizePx, name, reducedMotion } = options;
  const uid = `nsdk-${++svgCounter}`;

  const isAsleep = emotion === 'sommeil';
  const isSilent = emotion === 'silence';
  const isSuccess = emotion === 'reussite';
  const isError = emotion === 'erreur';
  const isThinking = emotion === 'reflexion';
  const isWelcoming = emotion === 'accueil';
  const isAssisting = emotion === 'assistance';

  const auraColor = isError
    ? '#F59E0B'
    : isSuccess
      ? '#10B981'
      : isSilent
        ? '#64748B'
        : colors.accent;

  const eyeColor = isError
    ? '#FBBF24'
    : isSuccess
      ? '#34D399'
      : isSilent
        ? '#94A3B8'
        : colors.accent;

  const pupilOffset = isThinking
    ? { x: 2.8, y: -2.2 }
    : isAssisting
      ? { x: -2.2, y: 0.5 }
      : isError
        ? { x: 0, y: 1.5 }
        : { x: 0, y: 0 };

  const animClass = reducedMotion
    ? ''
    : isSuccess
      ? 'neo-svg-celebrate'
      : isAsleep
        ? 'neo-svg-sleep'
        : isError
          ? 'neo-svg-error'
          : isThinking
            ? 'neo-svg-think'
            : 'neo-svg-float';

  const eyesMarkup = isAsleep
    ? `<g stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round" fill="none">
         <path d="M49 64 Q56 70 63 64" />
         <path d="M77 64 Q84 70 91 64" />
       </g>`
    : isSuccess
      ? `<g stroke="${eyeColor}" stroke-width="3.2" stroke-linecap="round" fill="none">
           <path d="M49 66 Q56 56 63 66" />
           <path d="M77 66 Q84 56 91 66" />
         </g>`
      : isSilent
        ? `<g stroke="${eyeColor}" stroke-width="2.6" stroke-linecap="round" fill="none">
             <line x1="50" y1="64" x2="62" y2="64" />
             <line x1="78" y1="64" x2="90" y2="64" />
           </g>`
        : `<g class="${reducedMotion ? '' : 'neo-eyes-blink'}">
             ${
               isError
                 ? `<g stroke="${eyeColor}" stroke-width="2" stroke-linecap="round" opacity="0.85">
                      <line x1="49" y1="54" x2="60" y2="56.5" />
                      <line x1="91" y1="54" x2="80" y2="56.5" />
                    </g>`
                 : ''
             }
             ${
               isThinking
                 ? `<g stroke="${eyeColor}" stroke-width="2" stroke-linecap="round" opacity="0.85">
                      <line x1="49" y1="56" x2="61" y2="55" />
                      <line x1="79" y1="53" x2="91" y2="55" />
                    </g>`
                 : ''
             }
             <circle cx="${56 + pupilOffset.x}" cy="${64 + pupilOffset.y}" r="6.8" fill="${eyeColor}" />
             <circle cx="${56 + pupilOffset.x}" cy="${64 + pupilOffset.y}" r="3.1" fill="#060A18" />
             <circle cx="${58.2 + pupilOffset.x}" cy="${61.5 + pupilOffset.y}" r="1.9" fill="#FFFFFF" />
             <circle cx="${84 + pupilOffset.x}" cy="${64 + pupilOffset.y}" r="6.8" fill="${eyeColor}" />
             <circle cx="${84 + pupilOffset.x}" cy="${64 + pupilOffset.y}" r="3.1" fill="#060A18" />
             <circle cx="${86.2 + pupilOffset.x}" cy="${61.5 + pupilOffset.y}" r="1.9" fill="#FFFFFF" />
           </g>`;

  const mouthMarkup =
    isWelcoming || isSuccess
      ? `<path d="M59 75 Q70 84 81 75" fill="none" stroke="#F8FAFC" stroke-width="2.4" stroke-linecap="round" />`
      : isError
        ? `<path d="M62 77 Q70 73.5 78 77" fill="none" stroke="#FBBF24" stroke-width="2.2" stroke-linecap="round" />`
        : isThinking
          ? `<circle cx="74" cy="76" r="2.2" fill="#F8FAFC" fill-opacity="0.9" />`
          : isAsleep || isSilent
            ? `<line x1="65" y1="76" x2="75" y2="76" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" />`
            : `<path d="M63 75.5 Q70 79.5 77 75.5" fill="none" stroke="#F8FAFC" stroke-opacity="0.9" stroke-width="2.2" stroke-linecap="round" />`;

  const extrasMarkup = isAsleep
    ? `<g fill="${auraColor}" font-size="11" font-weight="700" class="${reducedMotion ? '' : 'neo-zzz'}">
         <text x="104" y="34">Z</text>
         <text x="114" y="24" font-size="9">z</text>
       </g>`
    : isSuccess && !reducedMotion
      ? `<g>
           <circle cx="26" cy="28" r="3" fill="#34D399" class="neo-sparkle" />
           <circle cx="116" cy="30" r="2.8" fill="#FBBF24" class="neo-sparkle neo-sparkle-d2" />
           <circle cx="70" cy="5" r="2.5" fill="#38BDF8" class="neo-sparkle neo-sparkle-d1" />
         </g>`
      : isThinking && !reducedMotion
        ? `<g fill="${auraColor}">
             <circle cx="108" cy="34" r="2.2" class="neo-sparkle" />
             <circle cx="115" cy="26" r="3" class="neo-sparkle neo-sparkle-d1" />
           </g>`
        : '';

  return `
    <div class="neo-avatar-wrap" style="width:${sizePx}px;height:${sizePx}px;" role="img" aria-label="${name} — ${emotion}">
      <div class="neo-avatar-halo" style="background:radial-gradient(circle, ${auraColor}66 0%, ${colors.primary}33 55%, transparent 75%);opacity:${isAsleep || isSilent ? '0.2' : '0.45'}"></div>
      <svg viewBox="0 0 140 140" class="neo-svg ${animClass}" overflow="visible">
        <defs>
          <linearGradient id="bodyGrad-${uid}" x1="20" y1="15" x2="120" y2="125" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${colors.primary}" />
            <stop offset="55%" stop-color="${colors.secondary}" />
            <stop offset="100%" stop-color="${colors.primary}" stop-opacity="0.95" />
          </linearGradient>
          <linearGradient id="shellBorder-${uid}" x1="25" y1="15" x2="115" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85" />
            <stop offset="50%" stop-color="${auraColor}" stop-opacity="0.9" />
            <stop offset="100%" stop-color="${colors.primary}" stop-opacity="0.8" />
          </linearGradient>
          <radialGradient id="coreGlow-${uid}" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stop-color="${auraColor}" stop-opacity="0.95" />
            <stop offset="100%" stop-color="${colors.primary}" stop-opacity="0.1" />
          </radialGradient>
        </defs>

        <ellipse cx="70" cy="78" rx="54" ry="16" fill="none" stroke="${auraColor}" stroke-opacity="${isAsleep || isSilent ? 0.16 : 0.35}" stroke-width="1.5" stroke-dasharray="6 6" transform="rotate(-12 70 78)" class="${reducedMotion || isAsleep || isSilent ? '' : 'neo-orbit'}" />

        <path d="M42 40 C32 25, 24 26, 28 39 C30 46, 36 50, 42 52" fill="${colors.primary}" fill-opacity="0.85" stroke="${auraColor}" stroke-width="1.6" />
        <path d="M98 40 C108 25, 116 26, 112 39 C110 46, 104 50, 98 52" fill="${colors.primary}" fill-opacity="0.85" stroke="${auraColor}" stroke-width="1.6" />

        <g>
          <line x1="70" y1="26" x2="70" y2="16" stroke="${auraColor}" stroke-width="2" stroke-linecap="round" />
          <circle cx="70" cy="13" r="4.2" fill="${auraColor}" />
          <circle cx="70" cy="13" r="2" fill="#FFFFFF" fill-opacity="0.85" />
        </g>

        <path d="M70 25 C98 25, 112 43, 111 72 C110 99, 94 117, 70 117 C46 117, 30 99, 29 72 C28 43, 42 25, 70 25 Z"
              fill="url(#bodyGrad-${uid})" stroke="url(#shellBorder-${uid})" stroke-width="2.4"
              class="${reducedMotion ? '' : 'neo-body-breath'}" />

        <path d="M46 35 C56 29, 82 29, 94 36 C82 34, 58 34, 46 35 Z" fill="#FFFFFF" fill-opacity="0.32" />

        <rect x="39" y="46" width="62" height="36" rx="18" fill="#060A18" stroke="${auraColor}" stroke-opacity="0.55" stroke-width="1.6" />

        ${eyesMarkup}
        ${mouthMarkup}

        <polygon points="70,91 77,98 70,105 63,98" fill="url(#coreGlow-${uid})" stroke="${auraColor}" stroke-width="1.4" />

        <circle cx="22" cy="78" r="5.5" fill="${colors.primary}" stroke="${auraColor}" stroke-width="1.6" class="${reducedMotion ? '' : isWelcoming ? 'neo-hand-wave' : 'neo-hand-idle'}" />
        <circle cx="118" cy="78" r="5.5" fill="${colors.primary}" stroke="${auraColor}" stroke-width="1.6" class="${reducedMotion ? '' : 'neo-hand-idle'}" />

        ${extrasMarkup}
      </svg>
    </div>
  `;
}
