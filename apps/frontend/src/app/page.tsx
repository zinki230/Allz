'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HeroCarousel from '@/components/HeroCarousel';
import ProductCard from '@/components/ProductCard';
import SearchSuggestions from '@/components/SearchSuggestions';
import { useLocale } from '@/components/LocaleProvider';
import {
  formatCfa,
  getCatalog,
  productSizesLabel,
  type Catalog,
  type LocalizedText,
} from '@/lib/catalog';
import { useHomeContent } from '@/lib/home-content';

function pick(text: LocalizedText, locale: 'fr' | 'en'): string {
  return text[locale] || text.fr;
}

export default function HomePage() {
  const { locale, t, tv } = useLocale();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogUnavailable, setCatalogUnavailable] = useState(false);
  const home = useHomeContent();
  useEffect(() => {
    getCatalog()
      .then((value) => {
        setCatalog(value);
        setCatalogUnavailable(false);
      })
      .catch(() => {
        setCatalog(null);
        setCatalogUnavailable(true);
      });
  }, []);
  const popular = (catalog?.products ?? []).filter((product) => product.popular).slice(0, 3);
  const popularProducts = popular.length ? popular : (catalog?.products ?? []).slice(0, 3);
  // Mobile (maquette) : Femmes / Hommes / Enfants + sélection de catégorie.
  const [audience, setAudience] = useState<string>('Femme');
  const [searchQuery, setSearchQuery] = useState('');
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchThresholdRef = useRef<number | null>(null);
  const [searchFixed, setSearchFixed] = useState(false);

  useEffect(() => {
    const measureThreshold = () => {
      const node = searchWrapRef.current;
      if (!node || searchFixed) return;
      searchThresholdRef.current = node.getBoundingClientRect().top + window.scrollY;
    };
    measureThreshold();
    function onScroll() {
      const threshold = searchThresholdRef.current;
      if (threshold === null) return;
      setSearchFixed((isFixed) => {
        if (!isFixed && window.scrollY >= threshold) return true;
        if (isFixed && window.scrollY < threshold - 12) return false;
        return isFixed;
      });
    }
    window.addEventListener('resize', measureThreshold, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('resize', measureThreshold);
      window.removeEventListener('scroll', onScroll);
    };
  }, [searchFixed]);

  return (
    <>
      <Header variant="over" active="accueil" />
      <HeroCarousel
        slides={home.heroSlides}
        shopLabel={pick(home.texts.heroShop, locale)}
        promosLabel={pick(home.texts.heroPromos, locale)}
      />

      <main>
        <section className="brands-section" aria-label={t('home.brands')}>
          <div className="brands__logos">
            <div className="brands__track">
              {/* Plusieurs copies : la piste reste toujours plus large que
                  l'écran, même sur un très grand moniteur ou en dézoom. */}
              {[0, 1, 2, 3].map((group) => (
                <div
                  className="brands__group"
                  key={group}
                  aria-hidden={group === 0 ? undefined : true}
                >
                  {home.brands.map((brand, index) => (
                    <img
                      key={`${group}-${brand.src}-${index}`}
                      src={brand.src}
                      alt={group === 0 ? brand.alt : ''}
                      width={brand.size}
                      height={brand.size}
                      loading="lazy"
                      decoding="async"
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Mobile uniquement (≤720px, masqué en CSS sur desktop) : recherche,
            onglets Femme/Homme/Enfant et bannière promo — deuxième partie de
            l'accueil, juste sous les logos de marques. */}
        <div className={`home-mobile-head${searchFixed ? ' is-search-fixed' : ''}`}>
          <div ref={searchWrapRef} className={`home-search-wrap${searchFixed ? ' is-fixed' : ''}`}>
            <form className="home-mobile-search" role="search" action="/boutique" method="get">
              <label className="visually-hidden" htmlFor="home-mobile-search-input">
                {t('header.searchLabel')}
              </label>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                width={20}
                height={20}
                aria-hidden="true"
              >
                <circle cx={11} cy={11} r={7} />
                <path d="m16.5 16.5 4 4" strokeLinecap="round" />
              </svg>
              <input
                id="home-mobile-search-input"
                name="q"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t('header.searchPlaceholder')}
                autoComplete="off"
                enterKeyHint="search"
              />
            </form>
            <SearchSuggestions query={searchQuery} onNavigate={() => setSearchQuery('')} />
          </div>

          <div className="home-mobile-tabs" role="tablist" aria-label={t('home.categoriesTitle')}>
            {(catalog?.productCategories ?? []).map((value) => (
              <Link
                key={value}
                href={`/boutique?cat=${encodeURIComponent(value)}`}
                role="tab"
                aria-selected={audience === value}
                className={`home-mobile-tab${audience === value ? ' is-active' : ''}`}
                onClick={() => setAudience(value)}
              >
                {tv(value) === 'Enfant' ? 'Enfants' : tv(value)}
              </Link>
            ))}
          </div>
          <div className="home-mobile-promo">
            <img
              className="home-mobile-promo__img"
              src={home.promo.mobileImage || home.promo.image}
              alt=""
              width={1326}
              height={437}
              loading="lazy"
              decoding="async"
            />
            <span className="home-mobile-promo__scrim" aria-hidden="true" />
            <div className="home-mobile-promo__body">
              <p className="home-mobile-promo__title">{pick(home.promo.mobileTitle, locale)}</p>
              <p className="home-mobile-promo__sub">{pick(home.promo.mobileSub, locale)}</p>
              <Link className="home-mobile-promo__cta" href={home.promo.href || '/boutique'}>
                {pick(home.texts.buyNow, locale)}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  width={15}
                  height={15}
                >
                  <path d="M5 12h13M12 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
            <span className="home-mobile-promo__dots" aria-hidden="true">
              <span className="is-active" />
              <span />
            </span>
          </div>
        </div>

        <div className="wrap section home-collections">
          <div className="section-head">
            <h2 className="section-title">{pick(home.texts.collectionsTitle, locale)}</h2>
            <Link className="link-quiet" href="/boutique">
              {pick(home.texts.seeAll, locale)}
            </Link>
          </div>

          <div className="collections">
            {home.homeCollections.map((collection, index) => (
              <Link
                className="collection"
                href={`/boutique?collection=${encodeURIComponent(collection.label)}`}
                key={`${collection.label}-${index}`}
              >
                <img
                  className="collection__ring"
                  src={collection.src}
                  alt={collection.label}
                  width={204}
                  height={204}
                  loading="lazy"
                  decoding="async"
                />
                <p className="collection__label">{collection.label}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Mobile uniquement : « Catégories » + « Voir tout » façon maquette,
            rangée défilante de cartes (photo + libellé), une sélectionnée. */}
        <div className="wrap section home-categories-mobile">
          <div className="section-head">
            <h2 className="section-title">{pick(home.texts.categoriesTitle, locale)}</h2>
            <Link className="link-quiet" href="/boutique">
              {pick(home.texts.seeAll, locale)}
            </Link>
          </div>
          <div className="home-categories-mobile__row">
            {home.categories.map((category, index) => (
              <Link
                key={`${category.label}-${index}`}
                className="home-category-card"
                href={`/boutique?cat=${encodeURIComponent(category.label)}`}
              >
                <span className="home-category-card__media">
                  <img
                    src={category.src}
                    alt=""
                    width={630}
                    height={158}
                    loading="lazy"
                    decoding="async"
                  />
                </span>
                <span className="home-category-card__label">{category.label}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="wrap section home-popular">
          <div className="section-head">
            <h2 className="section-title section-title--mobile-trending">
              {pick(home.texts.popularTitle, locale)}
            </h2>
            <h2 className="section-title section-title--mobile" aria-hidden="true">
              {t('home.trending')}
            </h2>
            <Link className="link-quiet home-popular__seeall" href="/boutique">
              {pick(home.texts.seeAll, locale)}
            </Link>
          </div>

          {catalogUnavailable ? (
            <p className="catalog-unavailable" role="alert">
              Le catalogue est temporairement indisponible. Recharge la page pour réessayer.
            </p>
          ) : null}
          <div className="grid-products">
            {popularProducts.map((product) => (
              <ProductCard
                key={product.id}
                name={product.name}
                price={formatCfa(product.priceCfa)}
                meta={`${product.types.map(tv).join(' · ')}\n${t('product.sizes')} ${productSizesLabel(product)}`}
                rating={String(product.rating).replace('.', ',')}
                reviews={product.reviews}
                image={product.image}
                alt={product.alt}
                tier={product.tier}
                compact
                productId={product.id}
                sizes={product.sizes}
                variantIds={product.variantIds}
                href={`/produit/${product.id}`}
              />
            ))}
            <Link className="card card--more home-popular__more" href="/boutique">
              <span className="card--more__plus" aria-hidden="true">
                +
              </span>
              <span className="card--more__label">{pick(home.texts.seeMore, locale)}</span>
            </Link>
          </div>
        </div>

        <div className="wrap section">
          <div className="promo">
            <img
              className="promo__bg"
              src={home.promo.image}
              alt=""
              width={1326}
              height={437}
              loading="lazy"
              decoding="async"
            />
            <span className="promo__scrim" />
            <h2 className="promo__title">{pick(home.promo.title, locale)}</h2>
            <p className="promo__sub">{pick(home.promo.sub, locale)}</p>
            <Link className="promo__cta" href={home.promo.href || '/boutique'}>
              {pick(home.texts.learnMore, locale)}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                width={24}
                height={24}
              >
                <path d="M5 12h13M12 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>

        <div className="wrap section">
          <div className="section-head">
            <h2 className="section-title">{pick(home.texts.womenCategoriesTitle, locale)}</h2>
          </div>

          <div className="categories">
            {home.categories.map((category, index) => (
              <Link
                className={`category${category.left ? ' category--left' : ''}`}
                href={`/boutique?cat=${encodeURIComponent(category.label)}`}
                key={`${category.label}-${index}`}
              >
                <img
                  className="category__bg"
                  src={category.src}
                  alt=""
                  width={630}
                  height={158}
                  loading="lazy"
                  decoding="async"
                />
                <p className="category__label">{category.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
