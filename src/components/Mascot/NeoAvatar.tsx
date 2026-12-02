import { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import type { MascotColors, MascotEmotion } from '../../types/neo';

interface NeoAvatarProps {
  emotion: MascotEmotion;
  colors: MascotColors;
  sizePx?: number;
  reducedMotion?: boolean;
  name?: string;
  className?: string;
}

const EMOTION_LABELS: Record<MascotEmotion, string> = {
  accueil: 'Accueil chaleureux',
  repos: 'Repos attentif',
  reflexion: 'Réflexion',
  assistance: 'Assistance active',
  erreur: 'Compréhension bienveillante',
  reussite: 'Célébration de réussite',
  attente: 'Attente discrète',
  sommeil: 'Sommeil paisible',
  silence: 'Mode silencieux',
};

/**
 * Mascotte SVG originale NÉO : créature numérique lumineuse,
 * expressive et animée avec respiration, clignement naturel et transitions fluides.
 */
export function NeoAvatar({
  emotion,
  colors,
  sizePx = 112,
  reducedMotion = false,
  name = 'NÉO',
  className = '',
}: NeoAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const [isBlinking, setIsBlinking] = useState(false);

  // Clignement naturel des yeux
  useEffect(() => {
    if (reducedMotion || emotion === 'sommeil' || emotion === 'reussite') {
      setIsBlinking(false);
      return;
    }

    let blinkTimeout: number | undefined;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2800;
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [reducedMotion, emotion]);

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

  const floatAnimate = reducedMotion
    ? { y: 0, rotate: 0, scale: 1 }
    : isAsleep
      ? { y: [0, -2, 0], rotate: 0, scale: [1, 1.01, 1] }
      : isSuccess
        ? { y: [0, -10, 0, -6, 0], rotate: [0, -4, 4, 0], scale: [1, 1.06, 1] }
        : isError
          ? { y: [0, -3, 0], rotate: -4, scale: 1 }
          : isThinking
            ? { y: [0, -5, 0], rotate: 3, scale: 1 }
            : { y: [0, -6, 0], rotate: 0, scale: [1, 1.015, 1] };

  const floatTransition = reducedMotion
    ? { duration: 0.15 }
    : isSuccess
      ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' as const }
      : isAsleep
        ? { duration: 4.5, repeat: Infinity, ease: 'easeInOut' as const }
        : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const };

  // Décalage du regard selon l'état émotionnel
  const pupilOffset = isThinking
    ? { x: 2.8, y: -2.2 }
    : isAssisting
      ? { x: -2.2, y: 0.5 }
      : isError
        ? { x: 0, y: 1.5 }
        : { x: 0, y: 0 };

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: sizePx, height: sizePx }}
      role="img"
      aria-label={`${name} — ${EMOTION_LABELS[emotion]}`}
    >
      {/* Halo lumineux d'arrière-plan */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-1 rounded-full blur-xl pointer-events-none"
        animate={
          reducedMotion
            ? { opacity: isAsleep || isSilent ? 0.18 : 0.38 }
            : {
                opacity: isAsleep || isSilent ? [0.15, 0.22, 0.15] : [0.3, 0.52, 0.3],
                scale: isAsleep || isSilent ? 0.92 : [0.95, 1.08, 0.95],
              }
        }
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          background: `radial-gradient(circle, ${auraColor}66 0%, ${colors.primary}33 55%, transparent 75%)`,
        }}
      />

      <motion.svg
        viewBox="0 0 140 140"
        className="w-full h-full overflow-visible drop-shadow-[0_10px_22px_rgba(6,182,212,0.22)]"
        animate={floatAnimate}
        transition={floatTransition}
      >
        <defs>
          <linearGradient id={`bodyGrad-${uid}`} x1="20" y1="15" x2="120" y2="125" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={colors.primary} />
            <stop offset="55%" stopColor={colors.secondary} />
            <stop offset="100%" stopColor={colors.primary} stopOpacity="0.95" />
          </linearGradient>

          <linearGradient id={`shellBorder-${uid}`} x1="25" y1="15" x2="115" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="50%" stopColor={auraColor} stopOpacity="0.9" />
            <stop offset="100%" stopColor={colors.primary} stopOpacity="0.8" />
          </linearGradient>

          <radialGradient id={`coreGlow-${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={auraColor} stopOpacity="0.95" />
            <stop offset="100%" stopColor={colors.primary} stopOpacity="0.1" />
          </radialGradient>
        </defs>

        {/* Anneau orbital subtil */}
        <motion.ellipse
          cx="70"
          cy="78"
          rx="54"
          ry="16"
          fill="none"
          stroke={auraColor}
          strokeOpacity={isAsleep || isSilent ? 0.16 : 0.35}
          strokeWidth="1.5"
          strokeDasharray="6 6"
          transform="rotate(-12 70 78)"
          animate={
            reducedMotion || isAsleep || isSilent
              ? {}
              : { strokeDashoffset: [0, -24] }
          }
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        />

        {/* Antennes / Ailettes lumineuses */}
        <motion.path
          d="M42 40 C32 25, 24 26, 28 39 C30 46, 36 50, 42 52"
          fill={colors.primary}
          fillOpacity="0.85"
          stroke={auraColor}
          strokeWidth="1.6"
          animate={
            reducedMotion
              ? {}
              : isWelcoming || isSuccess
                ? { rotate: [0, -8, 4, 0] }
                : { rotate: [0, -2, 0] }
          }
          style={{ originX: '42px', originY: '48px' }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M98 40 C108 25, 116 26, 112 39 C110 46, 104 50, 98 52"
          fill={colors.primary}
          fillOpacity="0.85"
          stroke={auraColor}
          strokeWidth="1.6"
          animate={
            reducedMotion
              ? {}
              : isWelcoming || isSuccess
                ? { rotate: [0, 8, -4, 0] }
                : { rotate: [0, 2, 0] }
          }
          style={{ originX: '98px', originY: '48px' }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Petit cristal d'antenne sommitale */}
        <motion.g
          animate={
            reducedMotion
              ? {}
              : isThinking
                ? { y: [-2, -6, -2], scale: [1, 1.15, 1] }
                : { y: [0, -2, 0] }
          }
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <line x1="70" y1="26" x2="70" y2="16" stroke={auraColor} strokeWidth="2" strokeLinecap="round" />
          <circle cx="70" cy="13" r="4.2" fill={auraColor} />
          <circle cx="70" cy="13" r="2" fill="#FFFFFF" fillOpacity="0.85" />
        </motion.g>

        {/* Corps principal (forme organique futuriste) */}
        <motion.path
          d="M70 25 C98 25, 112 43, 111 72 C110 99, 94 117, 70 117 C46 117, 30 99, 29 72 C28 43, 42 25, 70 25 Z"
          fill={`url(#bodyGrad-${uid})`}
          stroke={`url(#shellBorder-${uid})`}
          strokeWidth="2.4"
          animate={
            reducedMotion
              ? {}
              : {
                  scaleY: [1, 1.022, 1],
                  scaleX: [1, 0.985, 1],
                }
          }
          style={{ originX: '70px', originY: '75px' }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Reflet vitreux supérieur */}
        <path
          d="M46 35 C56 29, 82 29, 94 36 C82 34, 58 34, 46 35 Z"
          fill="#FFFFFF"
          fillOpacity="0.32"
        />

        {/* Visière expressive sombre */}
        <rect
          x="39"
          y="46"
          width="62"
          height="36"
          rx="18"
          fill="#060A18"
          stroke={auraColor}
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />

        {/* YEUX EXPRESSIFS */}
        {isAsleep ? (
          <g stroke={eyeColor} strokeWidth="2.8" strokeLinecap="round" fill="none">
            <path d="M49 64 Q56 70 63 64" />
            <path d="M77 64 Q84 70 91 64" />
          </g>
        ) : isSuccess ? (
          <g stroke={eyeColor} strokeWidth="3.2" strokeLinecap="round" fill="none">
            <path d="M49 66 Q56 56 63 66" />
            <path d="M77 66 Q84 56 91 66" />
          </g>
        ) : isSilent ? (
          <g stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round" fill="none">
            <line x1="50" y1="64" x2="62" y2="64" />
            <line x1="78" y1="64" x2="90" y2="64" />
          </g>
        ) : (
          <motion.g
            animate={{
              scaleY: isBlinking ? 0.1 : 1,
            }}
            style={{ originY: '64px' }}
            transition={{ duration: 0.08 }}
          >
            {/* Sourcils expressifs selon l'état */}
            {isError && (
              <g stroke={eyeColor} strokeWidth="2" strokeLinecap="round" opacity="0.85">
                <line x1="49" y1="54" x2="60" y2="56.5" />
                <line x1="91" y1="54" x2="80" y2="56.5" />
              </g>
            )}
            {isThinking && (
              <g stroke={eyeColor} strokeWidth="2" strokeLinecap="round" opacity="0.85">
                <line x1="49" y1="56" x2="61" y2="55" />
                <line x1="79" y1="53" x2="91" y2="55" />
              </g>
            )}

            {/* Œil gauche */}
            <circle cx={56 + pupilOffset.x} cy={64 + pupilOffset.y} r="6.8" fill={eyeColor} />
            <circle cx={56 + pupilOffset.x} cy={64 + pupilOffset.y} r="3.1" fill="#060A18" />
            <circle cx={58.2 + pupilOffset.x} cy={61.5 + pupilOffset.y} r="1.9" fill="#FFFFFF" />

            {/* Œil droit */}
            <circle cx={84 + pupilOffset.x} cy={64 + pupilOffset.y} r="6.8" fill={eyeColor} />
            <circle cx={84 + pupilOffset.x} cy={64 + pupilOffset.y} r="3.1" fill="#060A18" />
            <circle cx={86.2 + pupilOffset.x} cy={61.5 + pupilOffset.y} r="1.9" fill="#FFFFFF" />
          </motion.g>
        )}

        {/* Bouche expressive */}
        {isWelcoming || isSuccess ? (
          <path
            d="M59 75 Q70 84 81 75"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : isError ? (
          <path
            d="M62 77 Q70 73.5 78 77"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ) : isThinking ? (
          <circle cx="74" cy="76" r="2.2" fill="#F8FAFC" fillOpacity="0.9" />
        ) : isAsleep || isSilent ? (
          <line
            x1="65"
            y1="76"
            x2="75"
            y2="76"
            stroke="#94A3B8"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M63 75.5 Q70 79.5 77 75.5"
            fill="none"
            stroke="#F8FAFC"
            strokeOpacity="0.9"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}

        {/* Cœur énergétique pectoral */}
        <motion.polygon
          points="70,91 77,98 70,105 63,98"
          fill={`url(#coreGlow-${uid})`}
          stroke={auraColor}
          strokeWidth="1.4"
          animate={
            reducedMotion || isAsleep || isSilent
              ? {}
              : { scale: [1, 1.12, 1], opacity: [0.8, 1, 0.8] }
          }
          style={{ originX: '70px', originY: '98px' }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Petites mains flottantes réactives */}
        <motion.circle
          cx="22"
          cy="78"
          r="5.5"
          fill={colors.primary}
          stroke={auraColor}
          strokeWidth="1.6"
          animate={
            reducedMotion
              ? {}
              : isWelcoming
                ? { y: [-2, -16, -4, -16, -2], x: [0, -3, 0] }
                : isAssisting
                  ? { x: [0, -8, -4], y: [0, -8, -6] }
                  : isSuccess
                    ? { y: [-6, -18, -6] }
                    : { y: [0, -4, 0] }
          }
          transition={{ duration: isWelcoming || isSuccess ? 1.2 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />

        <motion.circle
          cx="118"
          cy="78"
          r="5.5"
          fill={colors.primary}
          stroke={auraColor}
          strokeWidth="1.6"
          animate={
            reducedMotion
              ? {}
              : isSuccess
                ? { y: [-6, -18, -6] }
                : isAssisting
                  ? { x: [0, 6, 3], y: [0, -6, -4] }
                  : { y: [0, -4, 0] }
          }
          transition={{ duration: isSuccess ? 1.2 : 2.8, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }}
        />

        {/* Effets contextuels : Zzz pour sommeil, étincelles pour réussite, points pour réflexion */}
        {isAsleep && (
          <motion.g
            fill={auraColor}
            fontSize="11"
            fontWeight="700"
            animate={reducedMotion ? {} : { opacity: [0.3, 0.9, 0.3], y: [0, -6, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <text x="104" y="34">Z</text>
            <text x="114" y="24" fontSize="9">z</text>
          </motion.g>
        )}

        {isSuccess && !reducedMotion && (
          <g fill="#34D399">
            <motion.circle
              cx="26"
              cy="28"
              r="3"
              animate={{ scale: [0, 1.3, 0], opacity: [0, 1, 0] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
            <motion.circle
              cx="116"
              cy="30"
              r="2.8"
              fill="#FBBF24"
              animate={{ scale: [0, 1.4, 0], opacity: [0, 1, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.4 }}
            />
            <motion.circle
              cx="70"
              cy="5"
              r="2.5"
              fill="#38BDF8"
              animate={{ scale: [0, 1.3, 0], opacity: [0, 1, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
            />
          </g>
        )}

        {isThinking && !reducedMotion && (
          <g fill={auraColor}>
            <motion.circle
              cx="108"
              cy="34"
              r="2.2"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
            <motion.circle
              cx="115"
              cy="26"
              r="3"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: 0.3 }}
            />
          </g>
        )}
      </motion.svg>
    </div>
  );
}
