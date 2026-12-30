'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
let cache: string[] | null = null;

function normalizeBrands(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const brands: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const brand = item.trim();
    if (!brand) continue;
    const key = brand.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    brands.push(brand);
  }
  return brands;
}

export async function fetchManagedBrands(): Promise<string[]> {
  if (!API) return cache ?? [];
  try {
    const response = await fetch(`${API}/content/brands`, { cache: 'no-store' });
    if (!response.ok) return cache ?? [];
    const data = (await response.json()) as { brands?: unknown };
    cache = normalizeBrands(data.brands);
    return cache;
  } catch {
    return cache ?? [];
  }
}

export async function saveManagedBrands(brands: string[], token: string): Promise<string[]> {
  if (!API) throw new Error('API indisponible.');
  const response = await fetch(`${API}/admin/content/brands`, {
    method: 'PUT',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ brands }),
  });
  if (!response.ok) throw new Error('Enregistrement des marques impossible.');
  const data = (await response.json()) as { brands?: unknown };
  cache = normalizeBrands(data.brands);
  return cache;
}

export function useManagedBrands(): string[] {
  const [brands, setBrands] = useState<string[]>(() => cache ?? []);
  useEffect(() => {
    let cancelled = false;
    void fetchManagedBrands().then((list) => {
      if (!cancelled) setBrands(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return brands;
}

export { normalizeBrands };
