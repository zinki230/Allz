import seed from "@/data/catalog.json";

export type LocalizedText = {
  fr: string;
  en: string;
};

export type HeroSlide = {
  image: string;
  title: LocalizedText;
  sub: LocalizedText;
  href: string;
};

export type Brand = {
  src: string;
  size: number;
  alt: string;
};

export type HomeCollection = {
  src: string;
  label: string;
};

export type HomeCategory = {
  src: string;
  label: string;
  left: boolean;
};

export type Promo = {
  image: string;
  title: LocalizedText;
  sub: LocalizedText;
  href: string;
};

export type OnboardingSlide = {
  image: string;
  title: LocalizedText;
  sub: LocalizedText;
};

export type PromoRule = {
  /* Code promo unique, réglé dans le CMS ; le backend doit le revalider. */
  code: string;
  percent: number;
  minSubtotal: number;
};

export type CheckoutSettings = {
  /* Frais de livraison et règle de code promo (réglages CMS) */
  deliveryFee: number;
  promo: PromoRule;
};

export type Product = {
  id: string;
  name: string;
  priceCfa: number;
  image: string;
  alt: string;
  description?: LocalizedText;
  gallery?: string[];
  rating: number;
  reviews: number;
  collection: string;
  types: string[];
  colors: string[];
  sizes: number[];
  popular?: boolean;
};

export type CatalogRange = { min: number; max: number };

export type Catalog = {
  heroSlides: HeroSlide[];
  brands: Brand[];
  homeCollections: HomeCollection[];
  categories: HomeCategory[];
  promo: Promo;
  onboarding: OnboardingSlide[];
  checkout: CheckoutSettings;
  filterCollections: string[];
  types: string[];
  colors: string[];
  /* Réglages édités par l'admin dans le CMS */
  sizeRange: CatalogRange;
  priceRange: CatalogRange;
  sizeStep?: number;
  priceStep?: number;
  pageSize: number;
  products: Product[];
};

const DEFAULT_SIZE_STEP = 1;
const DEFAULT_PRICE_STEP = 500;
const DEFAULT_PAGE_SIZE = 6;

function toInt(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

function boundsFrom(values: number[]): CatalogRange | null {
  const usable = values.filter((value) => Number.isFinite(value));
  if (!usable.length) return null;
  return { min: Math.min(...usable), max: Math.max(...usable) };
}

const DEFAULT_DELIVERY_FEE = 300;

function resolveCheckout(raw: CheckoutSettings | undefined): CheckoutSettings {
  const promo = raw?.promo;
  return {
    deliveryFee: Math.max(0, toInt(raw?.deliveryFee, DEFAULT_DELIVERY_FEE)),
    promo: {
      code: typeof promo?.code === "string" ? promo.code.trim().toUpperCase() : "",
      percent: Math.min(100, Math.max(0, toInt(promo?.percent, 0))),
      minSubtotal: Math.max(0, toInt(promo?.minSubtotal, 0)),
    },
  };
}

/** Remise du code promo pour un sous-total donné. */
export function promoDiscount(promo: PromoRule, subtotal: number): number {
  if (!promo.code || promo.percent <= 0 || subtotal < promo.minSubtotal) return 0;
  return Math.round((subtotal * promo.percent) / 100);
}

function resolveRange(raw: CatalogRange | undefined, fallback: CatalogRange | null): CatalogRange {
  const min = toInt(raw?.min, fallback?.min ?? 0);
  const max = toInt(raw?.max, fallback?.max ?? min + 1);
  if (max > min) return { min, max };
  if (fallback && fallback.max > fallback.min) return fallback;
  return { min, max: min + 1 };
}

/**
 * Les bornes des curseurs (pointure et prix) et leur pas sont des réglages du CMS.
 * On tolère un payload incomplet : si `sizeRange` / `priceRange` est absent ou
 * incohérent (`min >= max`), on retombe sur les extrêmes réels des produits publiés
 * plutôt que de casser les curseurs.
 */
export function normalizeCatalog(raw: Catalog): Catalog {
  const products = Array.isArray(raw.products) ? raw.products : [];
  const sizes = boundsFrom(products.flatMap((product) => product.sizes ?? []));
  const prices = boundsFrom(products.map((product) => product.priceCfa));

  return {
    ...raw,
    products,
    onboarding: Array.isArray(raw.onboarding) ? raw.onboarding : [],
    checkout: resolveCheckout(raw.checkout),
    filterCollections: raw.filterCollections ?? [],
    types: raw.types ?? [],
    colors: raw.colors ?? [],
    sizeRange: resolveRange(raw.sizeRange, sizes),
    priceRange: resolveRange(raw.priceRange, prices),
    sizeStep: Math.max(1, toInt(raw.sizeStep, DEFAULT_SIZE_STEP)),
    priceStep: Math.max(1, toInt(raw.priceStep, DEFAULT_PRICE_STEP)),
    pageSize: Math.max(1, toInt(raw.pageSize, DEFAULT_PAGE_SIZE)),
  };
}

/**
 * Point d'accès unique aux contenus.
 * Aujourd'hui : données seed locales. Demain : remplacer le corps de
 * `getCatalog` par l'appel au CMS / à l'API admin, sans toucher aux pages.
 */
const catalog = normalizeCatalog(seed as Catalog);

export async function getCatalog(): Promise<Catalog> {
  return catalog;
}

export function getCatalogSync(): Catalog {
  return catalog;
}

export function findProduct(id: string): Product | undefined {
  return catalog.products.find((product) => product.id === id);
}

export function formatCfa(value: number): string {
  return `${value.toLocaleString("en-US")} FCFA`;
}

export function productSizesLabel(product: Product): string {
  const min = Math.min(...product.sizes);
  const max = Math.max(...product.sizes);
  return min === max ? `${min}` : `${min}-${max}`;
}
