'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Enveloppe un tableau large : boutons « précédent / suivant » quand la
 * largeur dépasse celle de l'écran.
 */
export default function AdminTableScroll({ children }: { children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const update = () => {
      const overflow = wrap.scrollWidth - wrap.clientWidth > 4;
      setHasOverflow(overflow);
      setCanLeft(wrap.scrollLeft > 2);
      setCanRight(wrap.scrollLeft + wrap.clientWidth < wrap.scrollWidth - 2);
    };
    update();
    wrap.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    if (wrap.firstElementChild) observer.observe(wrap.firstElementChild);
    window.addEventListener('resize', update);
    return () => {
      wrap.removeEventListener('scroll', update);
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  function scrollByPage(direction: 1 | -1) {
    const wrap = wrapRef.current;
    if (!wrap) return;
    wrap.scrollBy({
      left: direction * Math.max(wrap.clientWidth * 0.8, 220),
      behavior: 'smooth',
    });
  }

  return (
    <div className="admin-table-scroll">
      <div className="admin-table-wrap" ref={wrapRef}>
        {children}
      </div>
      {hasOverflow ? (
        <div className="admin-table-scroll__controls">
          <button
            className="admin-btn admin-btn--ghost admin-btn--sm"
            type="button"
            onClick={() => scrollByPage(-1)}
            disabled={!canLeft}
            aria-label="Faire défiler le tableau vers la gauche"
          >
            ← Précédent
          </button>
          <button
            className="admin-btn admin-btn--ghost admin-btn--sm"
            type="button"
            onClick={() => scrollByPage(1)}
            disabled={!canRight}
            aria-label="Faire défiler le tableau vers la droite"
          >
            Suivant →
          </button>
        </div>
      ) : null}
    </div>
  );
}
