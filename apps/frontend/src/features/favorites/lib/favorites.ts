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
