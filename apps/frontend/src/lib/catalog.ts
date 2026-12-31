import seed from '@/data/catalog.json';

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

/* Gammes éditées dans l'admin : une valeur par gamme. */
export type ProductTier = 'entree' | 'milieu' | 'haut' | 'premium';

/* Couleur de l'étiquette « Certified » selon la gamme. */
export type TierBadge = 'gold' | 'blue';

export const DEFAULT_TIERS: ProductTier[] = ['entree', 'milieu', 'haut', 'premium'];

const TIER_BADGES: Record<string, TierBadge> = { haut: 'blue', premium: 'gold', ultra: 'gold' };

export const TIER_LABELS: Record<string, string> = {
  entree: 'Entrée de gamme',
  milieu: 'Milieu de gamme',
  haut: 'Haut de gamme',
  premium: 'Premium',
  ultra: 'Premium',
};

/** Étiquette affichée pour une gamme (or = ultra haut de gamme, bleu = haut de gamme). */
export function tierBadge(tier?: string): TierBadge | null {
  if (!tier) return null;
  return TIER_BADGES[tier] ?? null;
}

export type Product = {
  id: string;
  name: string;
  brand?: string;
  priceCfa: number;
  image: string;
  video?: string;
  alt: string;
  description?: LocalizedText;
  gallery?: string[];
  rating: number;
  reviews: number;
  collection: string;
  /* Catégories d'acheteur (Femme, Homme, Enfant), liste gérée par l'admin */
  categories: string[];
  /* Types d'articles (Basket, Mocassins, ...), liste gérée par l'admin */
  types: string[];
  colors: string[];
  colorVariants?: Array<{ name: string; hex: string; images: string[] }>;
  sizes: number[];
  /* Gamme du produit, choisie à l'enregistrement dans l'admin */
  tier?: ProductTier;
  popular?: boolean;
  /** Backend variant identifiers indexed by numeric size, when loaded from API. */
  variantIds?: Record<string, string>;
  variantIdsByColor?: Record<string, Record<string, string>>;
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
  /* Listes éditables dans l'admin : ajout / retrait pilotent les filtres boutique */
  productCategories: string[];
  types: string[];
  colors: string[];
  /* Gammes proposées dans le formulaire produit et le filtre boutique */
  tiers: ProductTier[];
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
const DEFAULT_PAGE_SIZE = 100;

function toInt(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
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
      code: typeof promo?.code === 'string' ? promo.code.trim().toUpperCase() : '',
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
  const products = (Array.isArray(raw.products) ? raw.products : []).map((product) => ({
    ...product,
    categories: product.categories ?? [],
    types: product.types ?? [],
  }));
  const sizes = boundsFrom(products.flatMap((product) => product.sizes ?? []));
  const prices = boundsFrom(products.map((product) => product.priceCfa));

  return {
    ...raw,
    products,
    onboarding: Array.isArray(raw.onboarding) ? raw.onboarding : [],
    checkout: resolveCheckout(raw.checkout),
    filterCollections: raw.filterCollections ?? [],
    productCategories: raw.productCategories ?? [],
    types: raw.types ?? [],
    colors: raw.colors ?? [],
    tiers: Array.isArray(raw.tiers) && raw.tiers.length ? raw.tiers : DEFAULT_TIERS,
    sizeRange: resolveRange(raw.sizeRange, sizes),
    priceRange: resolveRange(raw.priceRange, prices),
    sizeStep: Math.max(1, toInt(raw.sizeStep, DEFAULT_SIZE_STEP)),
    priceStep: Math.max(1, toInt(raw.priceStep, DEFAULT_PRICE_STEP)),
    pageSize: Math.max(1, toInt(raw.pageSize, DEFAULT_PAGE_SIZE)),
  };
}

/**
 * Point d'accès unique aux contenus.
 * Marketing content still comes from the local content file. Product data is
 * loaded from the backend whenever an API URL is configured.
 */
const catalog = normalizeCatalog(seed as Catalog);

export async function getCatalog(): Promise<Catalog> {
  const baseUrl = process.env.API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!baseUrl) return catalog;
  try {
    type ProductRow = {
      id: string;
      slug: string;
      name: string;
      brand?: string | null;
      description?: string | null;
      descriptionEn?: string | null;
      videoUrl?: string | null;
      price: string | number;
      isFeatured?: boolean;
      tier?: 'ENTRY' | 'MID' | 'HIGH' | 'PREMIUM';
      images?: Array<{
        url: string;
        altText?: string | null;
        colorName?: string | null;
        colorHex?: string | null;
      }>;
      categories?: Array<{ category: { name: string; slug: string } }>;
      variants?: Array<{
        id: string;
        name: string;
        attributes: unknown;
        priceOverride?: string | number | null;
      }>;
    };
    const rows: ProductRow[] = [];
    const seen = new Set<string>();
    const limit = 100;
    for (let offset = 0; ; offset += limit) {
      const response = await fetch(
        `${baseUrl.replace(/\/$/, '')}/products?limit=${limit}&offset=${offset}`,
        { cache: 'no-store' },
      );
      if (!response.ok) {
        throw new Error(`Catalogue indisponible (réponse API ${response.status}).`);
      }
      const page = (await response.json()) as ProductRow[];
      for (const row of page) {
        if (seen.has(row.id)) throw new Error('Repeated catalog page');
        seen.add(row.id);
        rows.push(row);
      }
      if (page.length < limit) break;
    }
    const products: Product[] = rows.map((row) => {
      const variants = row.variants ?? [];
      const variantIds: Record<string, string> = {};
      const variantIdsByColor: Record<string, Record<string, string>> = {};
      const colorVariants = new Map<string, { name: string; hex: string; images: string[] }>();
      const sizes = variants.flatMap((variant) => {
        const attributes =
          variant.attributes && typeof variant.attributes === 'object'
            ? (variant.attributes as Record<string, unknown>)
            : {};
        const raw =
          attributes.size ?? attributes.pointure ?? variant.name.match(/\d+(?:\.\d+)?/)?.[0];
        const size = Number(raw);
        if (!Number.isFinite(size)) return [];
        const color = typeof attributes.color === 'string' ? attributes.color : '';
        if (color) {
          const colorKey = color.toLocaleLowerCase();
          variantIdsByColor[colorKey] ??= {};
          variantIdsByColor[colorKey]![String(size)] = variant.id;
          colorVariants.set(color, {
            name: color,
            hex: typeof attributes.colorHex === 'string' ? attributes.colorHex : '#808080',
            images: colorVariants.get(color)?.images ?? [],
          });
        } else variantIds[String(size)] = variant.id;
        return [size];
      });
      for (const productImage of row.images ?? []) {
        if (!productImage.colorName) continue;
        const existing = colorVariants.get(productImage.colorName);
        colorVariants.set(productImage.colorName, {
          name: productImage.colorName,
          hex: productImage.colorHex ?? existing?.hex ?? '#808080',
          images: [...(existing?.images ?? []), productImage.url],
        });
      }
      const image = row.images?.[0];
      return {
        id: row.slug,
        name: row.name,
        ...(row.brand ? { brand: row.brand } : {}),
        priceCfa: Number(row.price),
        image: image?.url ?? '/images/product-sneakers.png',
        alt: image?.altText ?? row.name,
        popular: row.isFeatured ?? false,
        tier:
          row.tier === 'ENTRY'
            ? 'entree'
            : row.tier === 'MID'
              ? 'milieu'
              : row.tier === 'HIGH'
                ? 'haut'
                : 'premium',
        ...(row.description
          ? {
              description: {
                fr: row.description,
                en: row.descriptionEn || row.description,
              },
            }
          : {}),
        ...(row.videoUrl ? { video: row.videoUrl } : {}),
        gallery: (row.images ?? []).filter(({ colorName }) => !colorName).map(({ url }) => url),
        rating: 0,
        reviews: 0,
        collection: row.categories?.[0]?.category.name ?? 'Toutes',
        categories: (row.categories ?? []).map(({ category }) => category.name),
        types: (row.categories ?? []).map(({ category }) => category.name),
        colors: [...colorVariants.keys()],
        colorVariants: [...colorVariants.values()],
        sizes: [...new Set(sizes)].sort((a, b) => a - b),
        variantIds,
        variantIdsByColor,
      };
    });
    return normalizeCatalog({
      ...catalog,
      products,
      pageSize: limit,
      filterCollections: [...new Set(products.map(({ collection }) => collection))],
      productCategories: [...new Set(products.flatMap(({ categories }) => categories))],
      types: [...new Set(products.flatMap(({ types }) => types))],
    });
  } catch (cause) {
    // Preserve Next.js dynamic-render signals so no-store pages are not
    // mistaken for prerender failures during a production build.
    throw cause;
  }
}

export function getCatalogSync(): Catalog {
  return catalog;
}

/** Compare deux noms de catégorie en tolérant la casse et le singulier/pluriel (Enfant/Enfants). */
export function matchesCategoryName(a: string, b: string): boolean {
  const normalize = (value: string) => value.trim().toLowerCase().replace(/s$/, '');
  return normalize(a) === normalize(b);
}

export function findProduct(id: string): Product | undefined {
  return catalog.products.find((product) => product.id === id);
}

/* Espace insécable fine (U+202F) rendue par fr-FR : on la remplace par une
   espace insécable standard (U+00A0) pour que le montant et « FCFA » ne se
   coupent jamais en fin de ligne. */
const NBSP = '\u00a0';

const cfaFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0,
});

/** Prix affiché partout sur le site : « 15 000 FCFA ». */
export function formatCfa(value: number): string {
  return `${cfaFormatter.format(value).replace(/[\u202f\u00a0]/g, NBSP)}${NBSP}FCFA`;
}

export function productSizesLabel(product: Product): string {
  const min = Math.min(...product.sizes);
  const max = Math.max(...product.sizes);
  return min === max ? `${min}` : `${min}-${max}`;
}
