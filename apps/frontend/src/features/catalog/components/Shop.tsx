'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/features/locale/components/LocaleProvider';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/features/catalog/components/ProductCard';
import { type Catalog, formatCfa, productSizesLabel } from '@/features/catalog/lib/catalog';

type FiltersState = {
  collection: string;
  types: Set<string>;
  colors: Set<string>;
  sizes: [number, number];
  prices: [number, number];
};

type Range = [number, number];

/**
 * Double curseur (min / max) avec deux `<input type="range">` superposés.
 * - les deux poignées restent toujours séparées d'au moins un `step`, donc aucune
 *   ne peut devenir inatteignable ni sortir des bornes ;
 * - un clic / glissement sur la piste déplace la poignée la plus proche.
 */
function DualRange({
  label,
  min,
  max,
  step,
  value,
  onChange,
  formatValue,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: Range;
  onChange: (next: Range) => void;
  formatValue: (value: number) => string;
}) {
  const [lo, hi] = value;
  const dragging = useRef<0 | 1 | null>(null);
  const span = Math.max(step, max - min);

  const percent = (v: number) => ((v - min) / span) * 100;

  function snap(raw: number): number {
    const clamped = Math.min(max, Math.max(min, raw));
    return Math.round((clamped - min) / step) * step + min;
  }

  function setThumb(index: 0 | 1, raw: number) {
    const v = snap(raw);
    if (index === 0) onChange([Math.max(min, Math.min(v, hi - step)), hi]);
    else onChange([lo, Math.min(max, Math.max(v, lo + step))]);
  }

  function valueAt(event: React.PointerEvent<HTMLDivElement>, rect: DOMRect): number {
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    return min + ratio * span;
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    // Un glissement sur une poignée est géré nativement par l'input : ne pas l'intercepter.
    if (event.button !== 0 || event.target instanceof HTMLInputElement) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;

    const target = snap(valueAt(event, rect));
    const index: 0 | 1 = Math.abs(target - lo) <= Math.abs(target - hi) ? 0 : 1;
    dragging.current = index;
    setThumb(index, target);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (dragging.current === null) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    setThumb(dragging.current, valueAt(event, rect));
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    dragging.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <div
      className="dual-range"
      role="group"
      aria-label={`${label} : ${formatValue(lo)} – ${formatValue(hi)}`}
    >
      <div
        className="dual-range__sliders"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="dual-range__track" aria-hidden="true">
          <span
            className="dual-range__fill"
            style={{ left: `${percent(lo)}%`, right: `${100 - percent(hi)}%` }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={lo}
          aria-label={`${label}, minimum`}
          aria-valuetext={formatValue(lo)}
          onChange={(event) => setThumb(0, Number(event.target.value))}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={hi}
          aria-label={`${label}, maximum`}
          aria-valuetext={formatValue(hi)}
          onChange={(event) => setThumb(1, Number(event.target.value))}
        />
      </div>
      <div className="dual-range__values" aria-hidden="true">
        <span>{formatValue(lo)}</span>
        <span>–</span>
        <span>{formatValue(hi)}</span>
      </div>
    </div>
  );
}

export default function Shop({
  catalog,
  initialQuery = '',
}: {
  catalog: Catalog;
  initialQuery?: string;
}) {
  const { t, tv } = useLocale();
  const pageSize = catalog.pageSize;
  const products = catalog.products;
  // Bornes et pas éditables dans le CMS (lib/catalog.ts les normalise si absents).
  const sizeMin = catalog.sizeRange.min;
  const sizeMax = catalog.sizeRange.max;
  const sizeStep = catalog.sizeStep ?? 1;
  const priceMin = catalog.priceRange.min;
  const priceMax = catalog.priceRange.max;
  const priceStep = catalog.priceStep ?? 500;

  const [query] = useState(initialQuery);
  const [filters, setFilters] = useState<FiltersState>({
    collection: 'Toutes',
    types: new Set(),
    colors: new Set(),
    sizes: [sizeMin, sizeMax],
    prices: [priceMin, priceMax],
  });

  // Les deux curseurs travaillent sur un brouillon, validé par « Appliquer ».
  const [draft, setDraft] = useState<{ sizes: Range; prices: Range }>({
    sizes: [sizeMin, sizeMax],
    prices: [priceMin, priceMax],
  });

  const [page, setPage] = useState(1);

  const rangesDirty =
    draft.sizes[0] !== filters.sizes[0] ||
    draft.sizes[1] !== filters.sizes[1] ||
    draft.prices[0] !== filters.prices[0] ||
    draft.prices[1] !== filters.prices[1];

  const rangesAtDefault =
    !rangesDirty &&
    filters.sizes[0] === sizeMin &&
    filters.sizes[1] === sizeMax &&
    filters.prices[0] === priceMin &&
    filters.prices[1] === priceMax;

  function toggleAttr(attr: 'types' | 'colors', value: string) {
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
      colors: new Set(),
      sizes: [sizeMin, sizeMax],
      prices: [priceMin, priceMax],
    });
    setDraft({ sizes: [sizeMin, sizeMax], prices: [priceMin, priceMax] });
    setPage(1);
  }, [sizeMin, sizeMax, priceMin, priceMax]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Un curseur laissé sur ses bornes ne filtre rien : un produit hors bornes
    // reste donc visible tant que l'utilisateur n'a pas bougé la poignée.
    const sizesActive = filters.sizes[0] !== sizeMin || filters.sizes[1] !== sizeMax;
    const pricesActive = filters.prices[0] !== priceMin || filters.prices[1] !== priceMax;

    return products.filter((product) => {
      if (q) {
        const hay = [product.name, product.alt, ...product.types, ...product.colors]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.collection !== 'Toutes' && product.collection !== filters.collection)
        return false;
      if (filters.types.size) {
        if (![...filters.types].some((v) => product.types.includes(v))) return false;
      }
      if (filters.colors.size) {
        if (![...filters.colors].some((v) => product.colors.includes(v))) return false;
      }
      if (product.sizes.length === 0) return false;
      if (sizesActive) {
        const [sizeLow, sizeHigh] = filters.sizes;
        if (Math.min(...product.sizes) > sizeHigh || Math.max(...product.sizes) < sizeLow)
          return false;
      }
      if (pricesActive) {
        const [priceLow, priceHigh] = filters.prices;
        if (product.priceCfa < priceLow || product.priceCfa > priceHigh) return false;
      }
      return true;
    });
  }, [query, filters, products, sizeMin, sizeMax, priceMin, priceMax]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Number.isNaN(page) || page < 1 ? 1 : Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  function applyFilters() {
    setFilters((prev) => ({ ...prev, sizes: draft.sizes, prices: draft.prices }));
    setPage(1);
  }

  function resetRanges() {
    const sizes: Range = [sizeMin, sizeMax];
    const prices: Range = [priceMin, priceMax];
    setDraft({ sizes, prices });
    setFilters((prev) => ({ ...prev, sizes, prices }));
    setPage(1);
  }

  return (
    <div className="shop">
      <Header variant="shop" />
      <main className="wrap shop__layout">
        <aside className="filters" aria-label="Filtres">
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
              {catalog.filterCollections.map((collection) => (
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
            <h2 className="filters__heading">{t('shop.categories')}</h2>
            <h3 className="filters__heading">{t('shop.types')}</h3>
            <ul className="checks">
              {catalog.types.map((type) => (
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
            <h3 className="filters__heading">{t('shop.color')}</h3>
            <ul className="checks">
              {catalog.colors.map((color) => (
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
            <DualRange
              label={t('shop.size')}
              min={sizeMin}
              max={sizeMax}
              step={sizeStep}
              value={draft.sizes}
              onChange={(sizes) => setDraft((prev) => ({ ...prev, sizes }))}
              formatValue={(value) => String(value)}
            />
          </div>

          <div className="filters__group filters__group--prices">
            <h3 className="filters__heading">{t('shop.price')}</h3>
            <DualRange
              label={t('shop.price')}
              min={priceMin}
              max={priceMax}
              step={priceStep}
              value={draft.prices}
              onChange={(prices) => setDraft((prev) => ({ ...prev, prices }))}
              formatValue={formatCfa}
            />
          </div>

          <div className="range-actions">
            <button
              className="btn-apply"
              type="button"
              onClick={applyFilters}
              disabled={!rangesDirty}
            >
              {t('shop.apply')}
            </button>
            <button
              className="btn-trash"
              type="button"
              onClick={resetRanges}
              disabled={rangesAtDefault}
              aria-label={t('shop.resetRanges')}
              title={t('shop.resetRanges')}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                width={16}
                height={16}
                aria-hidden="true"
              >
                <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </aside>

        <section aria-labelledby="shop-title">
          <h1 className="shop__title" id="shop-title">
            {t('shop.title')}
          </h1>
          <div className="shop__grid" style={{ marginTop: 'clamp(18px, 2vw, 28px)' }}>
            {slice.length === 0 ? (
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
                  price={formatCfa(product.priceCfa)}
                  meta={`${product.types.map(tv).join(' · ')}\n${t('product.sizes')} ${productSizesLabel(product)}`}
                  rating={String(product.rating).replace('.', ',')}
                  reviews={product.reviews}
                  image={product.image}
                  alt={product.alt}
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
      <Footer />
    </div>
  );
}
