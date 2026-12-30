'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Petits effets d'interface. Les anciennes animations d'apparition au scroll
 * (fade-in) sont retirées : le chargement est géré par les squelettes et le
 * lazy loading des images.
 */
export default function ClientEffects() {
  const pathname = usePathname();

  useEffect(() => {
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
      document.removeEventListener('click', onRevealPassword);
    };
  }, [pathname]);

  return null;
}
