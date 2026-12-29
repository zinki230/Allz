'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale } from '@/components/LocaleProvider';
import { useDebouncedValue } from '@/lib/hooks';
import { useFilterSettings } from '@/lib/filter-settings';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import { type Catalog, formatCfa, productSizesLabel } from '@/lib/catalog';

type FiltersState = {
  collection: string;
  types: Set<string>;
  tiers: Set<string>;
  categories: Set<string>;
  colors: Set<string>;
  /* Pointure choisie dans la liste déroulante, "" = toutes les pointures */
  size: string;
};

export default function Shop({
  catalog,
  initialQuery = '',
  audience = '',
}: {
  catalog: Catalog;
  initialQuery?: string;
  /** Catégorie d'acheteur imposée (Homme, Femme, Enfant) pour les pages dédiées. */
  audience?: string;
}) {
  const { t, tv } = useLocale();
  const pageSize = catalog.pageSize;
  const products = catalog.products;
  // Filtres éditables dans le backoffice (/admin/filtres).
  const filterSettings = useFilterSettings();
  const sizeMin = filterSettings.sizeMin;
  const sizeMax = filterSettings.sizeMax;
  const sizeStep = filterSettings.sizeStep;

  // Pointures proposées dans la liste déroulante (bornes et pas réglés dans le CMS).
  const sizeOptions = useMemo(() => {
    const list: number[] = [];
    for (let size = sizeMin; size <= sizeMax; size += sizeStep) list.push(size);
    return list;
  }, [sizeMin, sizeMax, sizeStep]);

  // Recherche au fil de la frappe : la saisie est appliquée après un court délai.
  const [query, setQuery] = useState(initialQuery);
  const debouncedQuery = useDebouncedValue(query, 250);
  const searching = query !== debouncedQuery;
  const [filters, setFilters] = useState<FiltersState>({
    collection: 'Toutes',
    types: new Set(),
    tiers: new Set(),
    categories: new Set(),
    colors: new Set(),
    size: '',
  });

  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  function toggleAttr(attr: 'categories' | 'types' | 'tiers' | 'colors', value: string) {
    setFilters((prev) => {
      const next = new Set(prev[attr] as Set<string>);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return { ...prev, [attr]: next };
    });
  }

  const clearFilters = useCallback(() => {
    setFilters({
      collection: 'Toutes',
      types: new Set(),
      tiers: new Set(),
      categories: new Set(),
      colors: new Set(),
      size: '',
    });
    setPage(1);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();

    return products.filter((product) => {
      if (q) {
        const hay = [
          product.name,
          product.alt,
          ...product.categories,
          ...product.types,
          ...product.colors,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.collection !== 'Toutes' && product.collection !== filters.collection)
        return false;
      if (filters.categories.size) {
        if (![...filters.categories].some((v) => product.categories.includes(v))) return false;
      }
      if (filters.types.size) {
        if (![...filters.types].some((v) => product.types.includes(v))) return false;
      }
      if (filters.tiers.size) {
        if (!product.tier || !filters.tiers.has(product.tier)) return false;
      }
      if (filters.colors.size) {
        if (![...filters.colors].some((v) => product.colors.includes(v))) return false;
      }
      if (audience && !product.categories.includes(audience)) return false;
      if (product.sizes.length === 0) return false;
      if (filters.size && !product.sizes.includes(Number(filters.size))) return false;
      return true;
    });
  }, [debouncedQuery, filters, products, audience]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Number.isNaN(page) || page < 1 ? 1 : Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="shop">
      <Header
        variant="shop"
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen((open) => !open)}
        initialQuery={initialQuery}
        query={query}
        onQueryChange={setQuery}
      />
      <main className={`wrap shop__layout${filtersOpen ? '' : ' shop__layout--full'}`}>
        <div className="shop__toolbar">
          <button
            className="filters-toggle"
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="shop-filters"
            aria-label={t('shop.filters')}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h10M4 12h16M4 17h6" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="8" cy="17" r="2" />
            </svg>
            <span className="visually-hidden">{t('shop.filters')}</span>
          </button>
        </div>

        {filtersOpen ? (
          <aside className="filters" id="shop-filters" aria-label={t('shop.filters')}>
            <div className="filters__group">
              <h2 className="filters__heading filters__heading--big">{t('shop.collections')}</h2>
              <ul className="filters__list">
                <li
                  className={`filters__list-item${filters.collection === 'Toutes' ? ' is-active' : ''}`}
                >
                  <button
                    className="filters__list-btn"
                    onClick={() => setFilters((prev) => ({ ...prev, collection: 'Toutes' }))}
                  >
                    {t('shop.all')}
                  </button>
                </li>
                {filterSettings.filterCollections.map((collection) => (
                  <li
                    key={collection}
                    className={`filters__list-item${filters.collection === collection ? ' is-active' : ''}`}
                  >
                    <button
                      className="filters__list-btn"
                      onClick={() => setFilters((prev) => ({ ...prev, collection }))}
                    >
                      {tv(collection)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="filters__group">
              <h3 className="filters__heading">{t('shop.categories')}</h3>
              <ul className="checks">
                {filterSettings.productCategories.map((category) => (
                  <li key={category}>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={filters.categories.has(category)}
                        onChange={() => toggleAttr('categories', category)}
                      />
                      {tv(category)}
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div className="filters__group">
              <h3 className="filters__heading">{t('shop.types')}</h3>
              <ul className="checks">
                {filterSettings.types.map((type) => (
                  <li key={type}>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={filters.types.has(type)}
                        onChange={() => toggleAttr('types', type)}
                      />
                      {tv(type)}
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div className="filters__group">
              <h3 className="filters__heading">{t('shop.tiers')}</h3>
              <ul className="checks">
                {filterSettings.tiers.map((tier) => (
                  <li key={tier}>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={filters.tiers.has(tier)}
                        onChange={() => toggleAttr('tiers', tier)}
                      />
                      {tv(tier)}
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div className="filters__group">
              <h3 className="filters__heading">{t('shop.color')}</h3>
              <ul className="checks">
                {filterSettings.colors.map((color) => (
                  <li key={color}>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={filters.colors.has(color)}
                        onChange={() => toggleAttr('colors', color)}
                      />
                      {tv(color)}
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div className="filters__group">
              <h3 className="filters__heading">{t('shop.size')}</h3>
              <div className="filters__select-wrap">
                <select
                  className="filters__select"
                  aria-label={t('shop.size')}
                  value={filters.size}
                  onChange={(event) => {
                    setFilters((prev) => ({ ...prev, size: event.target.value }));
                    setPage(1);
                  }}
                >
                  <option value="">{t('shop.allSizes')}</option>
                  {sizeOptions.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            </div>
          </aside>
        ) : null}

        <section aria-labelledby="shop-title">
          <h1 className="shop__title" id="shop-title">
            {debouncedQuery.trim() ? (
              <>
                {t('shop.searchResultsFor')}{' '}
                <span className="shop__title-query">{debouncedQuery.trim()}</span>
              </>
            ) : audience ? (
              tv(audience)
            ) : (
              t('shop.title')
            )}
          </h1>
          <div
            className="shop__grid"
            style={{ marginTop: 'clamp(18px, 2vw, 28px)' }}
            aria-busy={searching}
          >
            {searching ? (
              Array.from({ length: 6 }, (_, i) => (
                <div className="card card--compact skeleton-card" key={i} aria-hidden="true">
                  <div className="skeleton skeleton-card__media" />
                  <div className="skeleton skeleton-line skeleton-line--title" />
                  <div className="skeleton skeleton-line skeleton-line--meta" />
                  <div className="skeleton skeleton-line skeleton-line--price" />
                </div>
              ))
            ) : slice.length === 0 ? (
              <div className="shop__empty">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  width={32}
                  height={32}
                  aria-hidden="true"
                >
                  <path d="M12 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
                  <path d="M7.5 7.5h9" />
                </svg>
                <p>{t('shop.noResults')}</p>
                <button className="btn-link" onClick={clearFilters}>
                  {t('shop.resetFilters')}
                </button>
              </div>
            ) : (
              slice.map((product) => (
                <ProductCard
                  key={product.id}
                  name={product.name}
                  brand={product.brand}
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
                  hasColors={Boolean(product.colorVariants?.length)}
                  href={`/produit/${product.id}`}
                />
              ))
            )}
          </div>

          <nav className="pagination" aria-label="Pagination">
            <button
              className="pagination__step"
              disabled={safePage === 1}
              aria-disabled={safePage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {t('shop.previous')}
            </button>
            {Array.from({ length: totalPages }, (_, i) => {
              const p = i + 1;
              const isCurrent = p === safePage;
              return (
                <button
                  key={p}
                  className={`pagination__page${isCurrent ? ' is-current' : ''}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              );
            })}
            <button
              className="pagination__step"
              disabled={safePage === totalPages}
              aria-disabled={safePage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {t('shop.next')}
            </button>
          </nav>
        </section>
      </main>
    </div>
  );
}
