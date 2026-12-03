import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNeoCompanion } from '../../hooks/useNeoCompanion';

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Guidage visuel intelligent et non bloquant :
 * met en évidence l'élément ciblé et affiche une flèche directionnelle animée
 * sans jamais empêcher l'utilisateur d'interagir avec le reste de la page.
 */
export function VisualGuidanceOverlay() {
  const { engineState, preferences, effectiveReducedMotion } = useNeoCompanion();
  const [rect, setRect] = useState<TargetRect | null>(null);

  const guidance = engineState.guidance;
  const selector =
    preferences.mode === 'desactive' || preferences.mode === 'silencieux'
      ? undefined
      : guidance?.targetSelector;

  useEffect(() => {
    if (!selector) {
      setRect(null);
      return;
    }

    let highlightedEl: HTMLElement | null = null;

    const updateRect = () => {
      const el = document.querySelector<HTMLElement>(selector);
      if (!el) {
        setRect(null);
        return;
      }

      if (highlightedEl && highlightedEl !== el) {
        highlightedEl.classList.remove('neo-target-highlight');
      }
      highlightedEl = el;
      el.classList.add('neo-target-highlight');

      const box = el.getBoundingClientRect();
      setRect({
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
      });
    };

    updateRect();
    const t1 = window.setTimeout(updateRect, 150);
    const t2 = window.setTimeout(updateRect, 400);
    const t3 = window.setTimeout(updateRect, 700);
    window.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('resize', updateRect);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('scroll', updateRect);
      window.removeEventListener('resize', updateRect);
      if (highlightedEl) {
        highlightedEl.classList.remove('neo-target-highlight');
      }
    };
  }, [selector, guidance?.id]);

  if (!guidance || !selector || !rect || !guidance.showArrow) {
    return null;
  }

  // Positionne la flèche juste au-dessus ou à gauche selon l'espace disponible
  const placeAbove = rect.top > 76;
  const arrowLeft = Math.min(Math.max(rect.left + rect.width / 2 - 18, 12), window.innerWidth - 48);
  const arrowTop = placeAbove ? rect.top - 48 : rect.top + rect.height + 12;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden"
    >
      <motion.div
        key={guidance.id}
        initial={effectiveReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
        animate={
          effectiveReducedMotion
            ? { opacity: 1 }
            : {
                opacity: 1,
                scale: 1,
                y: placeAbove ? [0, 7, 0] : [0, -7, 0],
              }
        }
        transition={
          effectiveReducedMotion
            ? { duration: 0.1 }
            : { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
        }
        style={{
          position: 'fixed',
          top: arrowTop,
          left: arrowLeft,
        }}
        className="flex flex-col items-center drop-shadow-[0_4px_14px_rgba(45,212,191,0.7)]"
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          className={placeAbove ? '' : 'rotate-180'}
        >
          <path
            d="M18 4V29M18 29L8 19M18 29L28 19"
            stroke={preferences.colors.accent}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>
    </div>
  );
}
