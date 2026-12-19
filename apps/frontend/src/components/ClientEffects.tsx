'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const REVEAL_SELECTOR = [
  '.card',
  '.collection',
  '.category',
  '.brands',
  '.promo',
  '.section-head',
  '.auth__card',
  '.filters__group',
  '.home-mobile-promo',
  '.product__related',
  '.info-card',
  '.faq-item',
  '.account__card',
  '.cart__summary',
].join(',');

export default function ClientEffects() {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let batch = 0;

    const register = (root: ParentNode) => {
      const items: HTMLElement[] = [];
      if (root instanceof HTMLElement && root.matches(REVEAL_SELECTOR)) items.push(root);
      root.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((el) => items.push(el));

      items.forEach((el) => {
        if (el.dataset.reveal === '1') return;
        el.dataset.reveal = '1';
        if (prefersReduced) {
          el.classList.add('is-visible');
          return;
        }
        const rect = el.getBoundingClientRect();
        const viewport = window.innerHeight || document.documentElement.clientHeight;
        // Déjà à l'écran : on l'affiche tout de suite, sans clignotement.
        // On évite de masquer les éléments juste sous le premier écran :
        // ils restent visibles au rechargement (pas de clignotement).
        if (rect.top < viewport * 1.4 && rect.bottom > 0) {
          return;
        }
        el.classList.add('reveal');
        el.style.setProperty('--reveal-delay', `${(batch % 6) * 60}ms`);
        batch += 1;
      });
    };

    register(document);

    let observer: MutationObserver | undefined;
    if ('MutationObserver' in window) {
      observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node instanceof HTMLElement) register(node);
          });
        });
        requestAnimationFrame(checkReveal);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    // Révélation fiable basée sur le défilement (pas d'IntersectionObserver,
    // qui ne se déclenchait pas toujours dans cet environnement).
    let ticking = false;
    function checkReveal() {
      if (prefersReduced) return;
      const viewport = window.innerHeight || document.documentElement.clientHeight;
      document.querySelectorAll<HTMLElement>('.reveal:not(.is-visible)').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < viewport * 0.92 && rect.bottom > 0) {
          el.classList.add('is-visible');
        }
      });
      ticking = false;
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(checkReveal);
    }

    checkReveal();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    const onRevealPassword = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const toggle = target.closest<HTMLElement>('.field__reveal');
      if (!toggle) return;
      const wrap = toggle.closest<HTMLElement>('.field--password');
      const input = wrap?.querySelector<HTMLInputElement>('input');
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.classList.toggle('is-on', show);
    };
    document.addEventListener('click', onRevealPassword);

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('click', onRevealPassword);
    };
  }, [pathname]);

  return null;
}
