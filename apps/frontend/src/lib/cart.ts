'use client';

import { useMemo, useSyncExternalStore } from 'react';

/**
 * Panier local en attendant l'API panier.
 *
 * Une ligne = un produit + une pointure ; ajouter deux fois la même paire
 * incrémente la quantité plutôt que de créer un doublon.
 * À remplacer par `GET/POST/PATCH/DELETE /api/cart` quand le backend sera prêt.
 */

export type CartLine = {
  productId: string;
  size: number;
  quantity: number;
};

const CART_KEY = 'allz_cart';
const CART_EVENT = 'allz:cart';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CART_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CART_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function snapshot(): string {
  return window.localStorage.getItem(CART_KEY) ?? '';
}

function serverSnapshot(): string {
  return '';
}

function notify(): void {
  window.dispatchEvent(new Event(CART_EVENT));
}

function parse(raw: string): CartLine[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CartLine[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (line) =>
        typeof line?.productId === 'string' &&
        Number.isFinite(line.size) &&
        Number.isFinite(line.quantity) &&
        line.quantity > 0,
    );
  } catch {
    return [];
  }
}

function write(lines: CartLine[]): void {
  window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
  notify();
}

export function useCart(): CartLine[] {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return useMemo(() => parse(raw), [raw]);
}

export function useCartCount(): number {
  const lines = useCart();
  return lines.reduce((total, line) => total + line.quantity, 0);
}

export function addToCart(productId: string, size: number, quantity = 1): void {
  const lines = parse(snapshot());
  const existing = lines.find((line) => line.productId === productId && line.size === size);
  if (existing) existing.quantity += quantity;
  else lines.push({ productId, size, quantity });
  write(lines);
}

export function setLineQuantity(productId: string, size: number, quantity: number): void {
  const lines = parse(snapshot());
  const next = lines
    .map((line) =>
      line.productId === productId && line.size === size
        ? { ...line, quantity: Math.max(0, Math.min(99, quantity)) }
        : line,
    )
    .filter((line) => line.quantity > 0);
  write(next);
}

export function removeLine(productId: string, size: number): void {
  write(parse(snapshot()).filter((line) => !(line.productId === productId && line.size === size)));
}

export function removeProductFromCart(productId: string): void {
  write(parse(snapshot()).filter((line) => line.productId !== productId));
}

export function clearCart(): void {
  write([]);
}
