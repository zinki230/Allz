'use client';

import { useEffect, useState } from 'react';

/**
 * Retourne la valeur après un court délai.
 * Sert à la recherche au fil de la frappe : on filtre pendant que
 * l'utilisateur tape, sans relancer une opération à chaque touche.
 */
export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/** Vrai pendant que la valeur saisie n'est pas encore appliquée. */
export function useIsDebouncing<T>(value: T, debounced: T): boolean {
  return value !== debounced;
}
