'use client';

import { useSyncExternalStore } from 'react';
import {
  getCatalogSync,
  type Brand,
  type HeroSlide,
  type HomeCategory,
  type HomeCollection,
  type LocalizedText,
} from '@/lib/catalog';

/**
 * Contenus de la page d'accueil modifiables dans `/admin/accueil`.
 *
 * Stockage local de démonstration (`localStorage`) : le backend devra exposer
 * `GET /api/home` et `PUT /api/admin/home` avec la même forme — voir
 * docs/frontend/backoffice.md.
 */

export type HomePromo = {
  image: string;
  mobileImage: string;
  title: LocalizedText;
  sub: LocalizedText;
  mobileTitle: LocalizedText;
  mobileSub: LocalizedText;
  href: string;
};

export type HomeTexts = {
  collectionsTitle: LocalizedText;
  categoriesTitle: LocalizedText;
  popularTitle: LocalizedText;
  womenCategoriesTitle: LocalizedText;
  heroShop: LocalizedText;
  heroPromos: LocalizedText;
  seeAll: LocalizedText;
  seeMore: LocalizedText;
  buyNow: LocalizedText;
  learnMore: LocalizedText;
};

export type HomeContent = {
  heroSlides: HeroSlide[];
  brands: Brand[];
  homeCollections: HomeCollection[];
  categories: HomeCategory[];
  promo: HomePromo;
  texts: HomeTexts;
};

export const HOME_TEXT_FIELDS: Array<{
  key: keyof HomeTexts;
  label: string;
  multiline?: boolean;
}> = [
  { key: 'collectionsTitle', label: 'Titre de la section Collections' },
  { key: 'categoriesTitle', label: 'Titre de la section Catégories' },
  { key: 'popularTitle', label: 'Titre de la section Les plus populaires' },
  { key: 'womenCategoriesTitle', label: 'Titre de la section Catégories femme' },
  { key: 'heroShop', label: 'Bouton principal de la bannière' },
  { key: 'heroPromos', label: 'Bouton secondaire de la bannière' },
  { key: 'seeAll', label: 'Lien « Voir tout »' },
  { key: 'seeMore', label: 'Lien « Voir plus »' },
  { key: 'buyNow', label: 'Bouton « Acheter maintenant » (mobile)' },
  { key: 'learnMore', label: 'Lien « En savoir plus » (promo)' },
];

const KEY = 'allz_home_content_v1';
const EVENT = 'allz:home-content';

let defaultCache: HomeContent | null = null;
let defaultRaw = '';

function localized(value: unknown, fallback: LocalizedText): LocalizedText {
  const raw = (value ?? {}) as Partial<LocalizedText>;
  return {
    fr: typeof raw.fr === 'string' ? raw.fr : fallback.fr,
    en: typeof raw.en === 'string' ? raw.en : fallback.en,
  };
}

export function defaultHomeContent(): HomeContent {
  if (!defaultCache) {
    const catalog = getCatalogSync();
    defaultCache = {
      heroSlides: catalog.heroSlides.map((slide) => ({
        ...slide,
        title: { ...slide.title },
        sub: { ...slide.sub },
      })),
      brands: catalog.brands.map((brand) => ({ ...brand })),
      homeCollections: catalog.homeCollections.map((collection) => ({ ...collection })),
      categories: catalog.categories.map((category) => ({ ...category })),
      promo: {
        image: catalog.promo.image,
        mobileImage: catalog.promo.image,
        title: { ...catalog.promo.title },
        sub: { ...catalog.promo.sub },
        mobileTitle: {
          fr: 'PROFITEZ DE 15% DE RÉDUCTION SUR VOTRE PREMIER ACHAT',
          en: 'GET 15% OFF YOUR FIRST PURCHASE',
        },
        mobileSub: {
          fr: "Plus qu'une semaine avant de pouvoir profiter",
          en: 'Only one week left to take advantage',
        },
        href: catalog.promo.href,
      },
      texts: {
        collectionsTitle: { fr: 'Collections', en: 'Collections' },
        categoriesTitle: { fr: 'Catégories', en: 'Categories' },
        popularTitle: { fr: 'Les plus populaires', en: 'Most popular' },
        womenCategoriesTitle: { fr: 'Catégories femme', en: "Women's categories" },
        heroShop: { fr: 'Aller à la boutique', en: 'Go to the shop' },
        heroPromos: { fr: 'Voir les promos', en: 'See the deals' },
        seeAll: { fr: 'Voir tout', en: 'See all' },
        seeMore: { fr: 'Voir plus', en: 'See more' },
        buyNow: { fr: 'Acheter maintenant', en: 'Buy now' },
        learnMore: { fr: 'En savoir plus', en: 'Learn more' },
      },
    };
    defaultRaw = JSON.stringify(defaultCache);
  }
  return defaultCache;
}

/** Complète un contenu enregistré par une version plus ancienne (champs manquants). */
export function mergeHomeContent(parsed: Partial<HomeContent> | null | undefined): HomeContent {
  const base = defaultHomeContent();
  if (!parsed) return base;

  const heroSlides =
    Array.isArray(parsed.heroSlides) && parsed.heroSlides.length > 0
      ? parsed.heroSlides.map((slide, index) => {
          const fallback = base.heroSlides[index] ?? base.heroSlides[0];
          return {
            image:
              typeof slide?.image === 'string' && slide.image
                ? slide.image
                : (fallback?.image ?? ''),
            title: localized(slide?.title, fallback?.title ?? { fr: '', en: '' }),
            sub: localized(slide?.sub, fallback?.sub ?? { fr: '', en: '' }),
            href: typeof slide?.href === 'string' && slide.href ? slide.href : '/boutique',
          };
        })
      : base.heroSlides;

  const brands = Array.isArray(parsed.brands)
    ? parsed.brands
        .filter((brand) => brand && typeof brand.src === 'string')
        .map((brand) => ({
          src: brand.src,
          size: Number.isFinite(Number(brand.size)) ? Number(brand.size) : 100,
          alt: typeof brand.alt === 'string' ? brand.alt : 'Marque partenaire',
        }))
    : base.brands;

  const homeCollections = Array.isArray(parsed.homeCollections)
    ? parsed.homeCollections
        .filter((item) => item && typeof item.src === 'string')
        .map((item) => {
          const label = typeof item.label === 'string' ? item.label : '';
          return {
            src: item.src,
            // Ancienne faute de frappe enregistrée dans le contenu : « Barbouches ».
            label: label.trim().toLowerCase() === 'barbouches' ? 'Babouches' : label,
          };
        })
    : base.homeCollections;

  const categories = Array.isArray(parsed.categories)
    ? parsed.categories
        .filter((item) => item && typeof item.src === 'string')
        .map((item) => ({
          src: item.src,
          label: typeof item.label === 'string' ? item.label : '',
          left: Boolean(item.left),
        }))
    : base.categories;

  const rawPromo = (parsed.promo ?? {}) as Partial<HomePromo>;
  const promoImage =
    typeof rawPromo.image === 'string' && rawPromo.image ? rawPromo.image : base.promo.image;
  const promo: HomePromo = {
    image: promoImage,
    mobileImage:
      typeof rawPromo.mobileImage === 'string' && rawPromo.mobileImage
        ? rawPromo.mobileImage
        : promoImage,
    title: localized(rawPromo.title, base.promo.title),
    sub: localized(rawPromo.sub, base.promo.sub),
    mobileTitle: localized(rawPromo.mobileTitle, base.promo.mobileTitle),
    mobileSub: localized(rawPromo.mobileSub, base.promo.mobileSub),
    href: typeof rawPromo.href === 'string' && rawPromo.href ? rawPromo.href : '/boutique',
  };

  const rawTexts = (parsed.texts ?? {}) as Partial<Record<keyof HomeTexts, Partial<LocalizedText>>>;
  const texts = Object.fromEntries(
    HOME_TEXT_FIELDS.map(({ key }) => [key, localized(rawTexts[key], base.texts[key])]),
  ) as HomeTexts;

  return {
    heroSlides,
    brands,
    homeCollections,
    categories,
    promo,
    texts,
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

export function readHomeContent(): HomeContent {
  if (typeof window === 'undefined') return defaultHomeContent();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? mergeHomeContent(JSON.parse(raw) as Partial<HomeContent>) : defaultHomeContent();
  } catch {
    return defaultHomeContent();
  }
}

export function saveHomeContent(content: HomeContent): void {
  window.localStorage.setItem(KEY, JSON.stringify(content));
  window.dispatchEvent(new Event(EVENT));
}

export function resetHomeContent(): void {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function useHomeContent(): HomeContent {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  try {
    return mergeHomeContent(JSON.parse(raw) as Partial<HomeContent>);
  } catch {
    return defaultHomeContent();
  }
}
