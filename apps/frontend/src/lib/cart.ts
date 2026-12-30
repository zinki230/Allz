'use client';

import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { getAccessToken, subscribeSession } from '@/lib/session';

export type CartLine = {
  productId: string;
  size: number;
  quantity: number;
  variantId?: string;
  color?: string;
};

const CART_KEY = 'allz_cart';
const CART_EVENT = 'allz:cart';
const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CART_EVENT, onChange);
  window.addEventListener('storage', onChange);
  const unsubscribeSession = subscribeSession(onChange);
  return () => {
    window.removeEventListener(CART_EVENT, onChange);
    window.removeEventListener('storage', onChange);
    unsubscribeSession();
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

async function api(path: string, method: 'GET' | 'PUT' | 'DELETE', body?: unknown) {
  const token = getAccessToken();
  if (!baseUrl || !token) return null;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) return null;
  return response.status === 204 ? null : (response.json() as Promise<unknown>);
}

type ApiCart = {
  items?: Array<{
    variantId: string;
    quantity: number;
    variant: { name: string; attributes: unknown; product: { slug: string } };
  }>;
};
function linesFromApi(cart: ApiCart): CartLine[] {
  return (cart.items ?? []).flatMap((item) => {
    const attributes =
      item.variant.attributes && typeof item.variant.attributes === 'object'
        ? (item.variant.attributes as Record<string, unknown>)
        : {};
    const size = Number(
      attributes.size ?? attributes.pointure ?? item.variant.name.match(/\d+(?:\.\d+)?/)?.[0],
    );
    const color = typeof attributes.color === 'string' ? attributes.color : undefined;
    return Number.isFinite(size)
      ? [
          {
            productId: item.variant.product.slug,
            size,
            quantity: item.quantity,
            variantId: item.variantId,
            ...(color ? { color } : {}),
          },
        ]
      : [];
  });
}

export function useCart(): CartLine[] {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const syncingRef = useRef(false);
  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    // Debounce pour éviter les synchronisations concurrentes qui écrasent le panier.
    const timer = window.setTimeout(() => {
      if (syncingRef.current) return;
      syncingRef.current = true;
      let cancelled = false;
      void api('/cart', 'GET')
        .then(async (result) => {
          if (!result || cancelled) return;
          const remote = linesFromApi(result as ApiCart);
          // Preserve a just-created browser cart by sending its known variants before refreshing.
          for (const line of parse(snapshot())) {
            if (line.variantId && !remote.some((saved) => saved.variantId === line.variantId)) {
              await api(`/cart/items/${line.variantId}`, 'PUT', { quantity: line.quantity });
            }
          }
          const latest = await api('/cart', 'GET');
          if (!cancelled && latest) {
            const latestLines = linesFromApi(latest as ApiCart);
            // Fusionne au lieu d'écraser : conserve les articles locaux non présents côté serveur.
            const merged = [...latestLines];
            for (const local of parse(snapshot())) {
              const present = merged.some(
                (saved) =>
                  (local.variantId && saved.variantId === local.variantId) ||
                  (saved.productId === local.productId && saved.size === local.size),
              );
              if (!present) merged.push(local);
            }
            write(merged);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          syncingRef.current = false;
        });
      return () => {
        cancelled = true;
      };
    }, 250);
    return () => window.clearTimeout(timer);
  }, [raw]);
  return useMemo(() => parse(raw), [raw]);
}

export function useCartCount(): number {
  return useCart().reduce((total, line) => total + line.quantity, 0);
}

export function addToCart(
  productId: string,
  size: number,
  quantity = 1,
  variantId?: string,
  color?: string,
): void {
  const lines = parse(snapshot());
  const existing = lines.find((line) =>
    variantId && line.variantId
      ? line.variantId === variantId
      : line.productId === productId && line.size === size && line.color === color,
  );
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + quantity);
    if (variantId) existing.variantId = variantId;
    if (color) existing.color = color;
  } else
    lines.push({
      productId,
      size,
      quantity,
      ...(variantId ? { variantId } : {}),
      ...(color ? { color } : {}),
    });
  const saved = lines.find((line) =>
    variantId
      ? line.variantId === variantId
      : line.productId === productId && line.size === size && line.color === color,
  )!;
  write(lines);
  if (saved.variantId)
    void api(`/cart/items/${saved.variantId}`, 'PUT', { quantity: saved.quantity }).catch(
      () => undefined,
    );
}

export function setLineQuantity(
  productId: string,
  size: number,
  quantity: number,
  variantId?: string,
  color?: string,
): void {
  const matches = (line: CartLine) =>
    variantId && line.variantId
      ? line.variantId === variantId
      : line.productId === productId && line.size === size && line.color === color;
  const current = parse(snapshot()).find(matches);
  const next = parse(snapshot())
    .map((line) =>
      matches(line) ? { ...line, quantity: Math.max(0, Math.min(99, quantity)) } : line,
    )
    .filter((line) => line.quantity > 0);
  write(next);
  if (current?.variantId) {
    if (quantity <= 0)
      void api(`/cart/items/${current.variantId}`, 'DELETE').catch(() => undefined);
    else
      void api(`/cart/items/${current.variantId}`, 'PUT', {
        quantity: Math.min(99, quantity),
      }).catch(() => undefined);
  }
}

export function removeLine(
  productId: string,
  size: number,
  variantId?: string,
  color?: string,
): void {
  const matches = (line: CartLine) =>
    variantId && line.variantId
      ? line.variantId === variantId
      : line.productId === productId && line.size === size && line.color === color;
  const current = parse(snapshot()).find(matches);
  write(parse(snapshot()).filter((line) => !matches(line)));
  if (current?.variantId)
    void api(`/cart/items/${current.variantId}`, 'DELETE').catch(() => undefined);
}

export function removeProductFromCart(productId: string): void {
  for (const line of parse(snapshot()).filter((item) => item.productId === productId))
    removeLine(line.productId, line.size, line.variantId, line.color);
}

export async function clearCart(): Promise<void> {
  const lines = parse(snapshot());
  // Supprime d'abord côté serveur, puis vide le panier local pour éviter
  // qu'une synchronisation ultérieure ne réimporte les articles.
  for (const line of lines)
    if (line.variantId) await api(`/cart/items/${line.variantId}`, 'DELETE').catch(() => undefined);
  write([]);
}
