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
].join(',');

export default function ClientEffects() {
  const pathname = usePathname();

  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
    items.forEach((el, i) => {
      el.classList.add('reveal');
      el.style.setProperty('--reveal-delay', `${(i % 6) * 60}ms`);
    });

    let io: IntersectionObserver | undefined;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
      );
      items.forEach((el) => io!.observe(el));
    } else {
      items.forEach((el) => el.classList.add('is-visible'));
    }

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
      io?.disconnect();
      document.removeEventListener('click', onRevealPassword);
    };
  }, [pathname]);

  return null;
}
