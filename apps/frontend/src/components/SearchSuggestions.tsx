'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/components/LocaleProvider';
import { useDebouncedValue } from '@/lib/hooks';
import { formatCfa, getCatalog, type Catalog } from '@/lib/catalog';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function Highlight({ text, query }: { text: string; query: string }) {
  const clean = query.trim();
  if (!clean) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(clean)})`, 'ig'));
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === clean.toLowerCase() ? (
          <mark key={index}>{part}</mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export default function SearchSuggestions({
  query,
  onNavigate,
}: {
  query: string;
  onNavigate?: () => void;
}) {
  const { locale, t, tv } = useLocale();
  const debounced = useDebouncedValue(query.trim(), 200);
  const searching = query.trim() !== debounced;
  const active = query.trim().length > 0;
  const [dismissed, setDismissed] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const [catalog, setCatalog] = useState<Catalog | null>(null);
  useEffect(() => {
    getCatalog()
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);
  const products = catalog?.products ?? [];

  useEffect(() => {
    if (!active) setDismissed('');
  }, [active]);

  useEffect(() => {
    function handlePointer(event: PointerEvent) {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (rootRef.current?.contains(target)) return;
      if (target.closest('.search, .home-search-wrap')) return;
      setDismissed(query);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setDismissed(query);
    }
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [query]);

  const matches = useMemo(() => {
    const q = debounced.toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return products
      .filter((product) => {
        const hay = [
          product.name,
          product.alt,
          product.brand ?? '',
          ...product.types.map(tv),
          ...product.categories.map(tv),
          ...product.colors.map(tv),
        ]
          .join(' ')
          .toLowerCase();
        return tokens.every((token) => hay.includes(token));
      })
      .sort((a, b) => {
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        const aStart = aName.startsWith(q) ? 0 : 1;
        const bStart = bName.startsWith(q) ? 0 : 1;
        if (aStart !== bStart) return aStart - bStart;
        return b.rating - a.rating;
      });
  }, [debounced, products, tv]);

  const visible = active && dismissed !== query;
  if (!visible) return null;

  const shown = matches.slice(0, 5);
  const href = `/boutique?q=${encodeURIComponent(debounced || query.trim())}`;

  function close() {
    setDismissed(query);
    onNavigate?.();
  }

  return (
    <div
      className="search-suggest"
      ref={rootRef}
      role="listbox"
      aria-label={t('header.searchLabel')}
    >
      {searching ? (
        <div className="search-suggest__loading" aria-busy="true" aria-label={t('search.loading')}>
          {Array.from({ length: 3 }, (_, index) => (
            <div className="search-suggest__row" key={index} aria-hidden="true">
              <span className="skeleton search-suggest__thumb-skeleton" />
              <span className="search-suggest__row-lines">
                <span className="skeleton skeleton-line skeleton-line--title" />
                <span className="skeleton skeleton-line skeleton-line--meta" />
              </span>
            </div>
          ))}
        </div>
      ) : shown.length === 0 ? (
        <p className="search-suggest__empty">{t('search.noSuggestion')}</p>
      ) : (
        <>
          <ul className="search-suggest__list">
            {shown.map((product) => (
              <li key={product.id} role="option" aria-selected={false}>
                <Link
                  className="search-suggest__item"
                  href={`/produit/${product.id}`}
                  onClick={close}
                >
                  <span className="search-suggest__thumb">
                    <img
                      src={product.image}
                      alt=""
                      width={46}
                      height={46}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="search-suggest__info">
                    <span className="search-suggest__name">
                      <Highlight text={product.name} query={debounced} />
                    </span>
                    <span className="search-suggest__meta">
                      {product.types.map(tv).join(' · ')} · {locale === 'en' ? 'Size' : 'Pointure'}{' '}
                      {product.sizes.length
                        ? `${Math.min(...product.sizes)}-${Math.max(...product.sizes)}`
                        : '—'}
                    </span>
                  </span>
                  <span className="search-suggest__price">{formatCfa(product.priceCfa)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="search-suggest__all" href={href} onClick={close}>
            {t('search.seeAllResults', { count: matches.length })}
          </Link>
        </>
      )}
    </div>
  );
}
