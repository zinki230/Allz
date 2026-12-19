'use client';

import { useSyncExternalStore } from 'react';
import seed from '@/data/catalog.json';

/**
 * Filtres de la boutique modifiables dans `/admin/filtres`.
 *
 * Les valeurs par défaut viennent du catalogue (`catalog.json`). Les
 * modifications sont conservées dans `localStorage` pour la démonstration.
 * Le backend devra exposer `GET/PUT /api/admin/filters` — voir
 * docs/frontend/backoffice.md.
 */

export type FilterSettings = {
  filterCollections: string[];
  productCategories: string[];
  types: string[];
  tiers: string[];
  colors: string[];
  sizeMin: number;
  sizeMax: number;
  sizeStep: number;
};

const KEY = 'allz_filter_settings_v1';
const EVENT = 'allz:filters';

let defaultCache: FilterSettings | null = null;
let defaultRaw = '';

export function defaultFilterSettings(): FilterSettings {
  if (!defaultCache) {
    const raw = seed as {
      filterCollections: string[];
      productCategories: string[];
      types: string[];
      tiers: string[];
      colors: string[];
      sizeRange: { min: number; max: number };
      sizeStep?: number;
    };
    defaultCache = {
      filterCollections: raw.filterCollections,
      productCategories: raw.productCategories,
      types: raw.types,
      tiers: raw.tiers,
      colors: raw.colors,
      sizeMin: raw.sizeRange.min,
      sizeMax: raw.sizeRange.max,
      sizeStep: raw.sizeStep ?? 1,
    };
    defaultRaw = JSON.stringify(defaultCache);
  }
  return defaultCache;
}

/** Complète un réglage enregistré et corrige les bornes incohérentes. */
export function mergeFilterSettings(
  parsed: Partial<FilterSettings> | null | undefined,
): FilterSettings {
  const base = defaultFilterSettings();
  if (!parsed) return base;
  const sizeMin = Number.isFinite(parsed.sizeMin) ? Number(parsed.sizeMin) : base.sizeMin;
  const sizeMax = Number.isFinite(parsed.sizeMax) ? Number(parsed.sizeMax) : base.sizeMax;
  const sizeStep =
    Number.isFinite(parsed.sizeStep) && Number(parsed.sizeStep) >= 1 ? Number(parsed.sizeStep) : 1;
  const validMin = sizeMin < sizeMax;
  return {
    filterCollections: parsed.filterCollections ?? base.filterCollections,
    productCategories: parsed.productCategories ?? base.productCategories,
    types: parsed.types ?? base.types,
    tiers: parsed.tiers ?? base.tiers,
    colors: parsed.colors ?? base.colors,
    sizeMin: validMin ? sizeMin : base.sizeMin,
    sizeMax: validMin ? sizeMax : base.sizeMax,
    sizeStep,
  };
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function snapshot(): string {
  return window.localStorage.getItem(KEY) ?? defaultRaw;
}

function serverSnapshot(): string {
  return defaultRaw;
}

export function readFilterSettings(): FilterSettings {
  if (typeof window === 'undefined') return defaultFilterSettings();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw
      ? mergeFilterSettings(JSON.parse(raw) as Partial<FilterSettings>)
      : defaultFilterSettings();
  } catch {
    return defaultFilterSettings();
  }
}

export function saveFilterSettings(settings: FilterSettings): void {
  window.localStorage.setItem(KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event(EVENT));
}

export function resetFilterSettings(): void {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function useFilterSettings(): FilterSettings {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  try {
    return mergeFilterSettings(JSON.parse(raw) as Partial<FilterSettings>);
  } catch {
    return defaultFilterSettings();
  }
}
