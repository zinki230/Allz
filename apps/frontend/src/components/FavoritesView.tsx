'use client';

import Link from 'next/link';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import ProductCard from '@/components/ProductCard';
import { useLocale } from '@/components/LocaleProvider';
import { formatCfa, productSizesLabel, type Catalog } from '@/lib/catalog';
import { useFavoriteNames } from '@/lib/favorites';

export default function FavoritesView({ catalog }: { catalog: Catalog }) {
  const { t, tv } = useLocale();
  const names = useFavoriteNames();
  const favorites = catalog.products.filter((product) => names.includes(product.name));

  return (
    <div className="info-page">
      <Header variant="shop" />
      <main className="wrap info">
        <h1 className="info__title">{t('favorites.title')}</h1>
        <p className="info__intro">
          {favorites.length > 0
            ? t('favorites.count', { count: favorites.length })
            : t('favorites.emptyIntro')}
        </p>

        {favorites.length === 0 ? (
          <div className="favorites__empty">
            <span className="favorites__heart" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6}>
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </span>
            <p>{t('favorites.empty')}</p>
            <Link className="contact__btn" href="/boutique">
              {t('cart.emptyCta')}
            </Link>
          </div>
        ) : (
          <div className="shop__grid favorites__grid">
            {favorites.map((product) => (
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
                href={`/produit/${product.id}`}
              />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
