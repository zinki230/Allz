'use client';

import { useSyncExternalStore } from 'react';

/**
 * Favoris locaux, rattachés à l'utilisateur connecté.
 * Lecture via `useSyncExternalStore` pour rester cohérent entre rendu serveur
 * et hydratation, sans `setState` dans un effet.
 *
 * À remplacer par `GET/POST/DELETE /api/favorites` quand le backend sera prêt.
 */

const FAVORITES_EVENT = 'allz:favorites';
const PREFIX = 'allz_fav:';

function storageKey(id: string): string {
  return `${PREFIX}${id}`;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(FAVORITES_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(FAVORITES_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useIsFavorite(id: string): boolean {
  return (
    useSyncExternalStore(
      subscribe,
      () => (window.localStorage.getItem(storageKey(id)) === '1' ? '1' : '0'),
      () => '0',
    ) === '1'
  );
}

export function toggleFavorite(id: string): void {
  const key = storageKey(id);
  const next = window.localStorage.getItem(key) === '1' ? '0' : '1';
  window.localStorage.setItem(key, next);
  window.dispatchEvent(new Event(FAVORITES_EVENT));
}

/** Liste des noms de produits en favori pour l'utilisateur courant. */
export function favoriteNames(): string[] {
  const names: string[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (key && key.startsWith(PREFIX) && window.localStorage.getItem(key) === '1') {
      names.push(key.slice(PREFIX.length));
    }
  }
  return names.sort();
}

export function useFavoriteNames(): string[] {
  const raw = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(favoriteNames()),
    () => '[]',
  );
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}
