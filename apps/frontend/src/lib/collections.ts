'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
let cache: string[] | null = null;

function normalizeCollections(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const items: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const name = item.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(name);
  }
  return items;
}

export async function fetchManagedCollections(): Promise<string[]> {
  if (!API) return cache ?? [];
  try {
    const response = await fetch(`${API}/content/collections`, { cache: 'no-store' });
    if (!response.ok) return cache ?? [];
    const data = (await response.json()) as { collections?: unknown };
    cache = normalizeCollections(data.collections);
    return cache;
  } catch {
    return cache ?? [];
  }
}

export async function saveManagedCollections(
  collections: string[],
  token: string,
): Promise<string[]> {
  if (!API) throw new Error('API indisponible.');
  const response = await fetch(`${API}/admin/content/collections`, {
    method: 'PUT',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ brands: collections }),
  });
  if (!response.ok) throw new Error('Enregistrement des collections impossible.');
  const data = (await response.json()) as { collections?: unknown };
  cache = normalizeCollections(data.collections);
  return cache;
}

export function useManagedCollections(): string[] {
  const [collections, setCollections] = useState<string[]>(() => cache ?? []);
  useEffect(() => {
    let cancelled = false;
    void fetchManagedCollections().then((list) => {
      if (!cancelled) setCollections(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return collections;
}
