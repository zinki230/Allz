'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { getAccessToken, subscribeSession } from '@/lib/session';

export type CartLine = {
  productId: string;
  size: number;
  quantity: number;
  variantId?: string;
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
    return Number.isFinite(size)
      ? [
          {
            productId: item.variant.product.slug,
            size,
            quantity: item.quantity,
            variantId: item.variantId,
          },
        ]
      : [];
  });
}

export function useCart(): CartLine[] {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  useEffect(() => {
    let cancelled = false;
    const token = getAccessToken();
    if (!token) return;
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
        if (!cancelled && latest) write(linesFromApi(latest as ApiCart));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [raw]);
  return useMemo(() => parse(raw), [raw]);
}

export function useCartCount(): number {
  return useCart().reduce((total, line) => total + line.quantity, 0);
}

export function addToCart(productId: string, size: number, quantity = 1, variantId?: string): void {
  const lines = parse(snapshot());
  const existing = lines.find((line) => line.productId === productId && line.size === size);
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + quantity);
    if (variantId) existing.variantId = variantId;
  } else lines.push({ productId, size, quantity, ...(variantId ? { variantId } : {}) });
  const saved = lines.find((line) => line.productId === productId && line.size === size)!;
  write(lines);
  if (saved.variantId)
    void api(`/cart/items/${saved.variantId}`, 'PUT', { quantity: saved.quantity }).catch(
      () => undefined,
    );
}

export function setLineQuantity(productId: string, size: number, quantity: number): void {
  const current = parse(snapshot()).find(
    (line) => line.productId === productId && line.size === size,
  );
  const next = parse(snapshot())
    .map((line) =>
      line.productId === productId && line.size === size
        ? { ...line, quantity: Math.max(0, Math.min(99, quantity)) }
        : line,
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

export function removeLine(productId: string, size: number): void {
  const current = parse(snapshot()).find(
    (line) => line.productId === productId && line.size === size,
  );
  write(parse(snapshot()).filter((line) => !(line.productId === productId && line.size === size)));
  if (current?.variantId)
    void api(`/cart/items/${current.variantId}`, 'DELETE').catch(() => undefined);
}

export function removeProductFromCart(productId: string): void {
  for (const line of parse(snapshot()).filter((item) => item.productId === productId))
    removeLine(line.productId, line.size);
}

export function clearCart(): void {
  const lines = parse(snapshot());
  write([]);
  for (const line of lines)
    if (line.variantId) void api(`/cart/items/${line.variantId}`, 'DELETE').catch(() => undefined);
}
