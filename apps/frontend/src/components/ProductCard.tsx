'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import CertifiedBadge from '@/components/CertifiedBadge';
import { useLocale } from '@/components/LocaleProvider';
import { toggleFavorite, useIsFavorite } from '@/lib/favorites';
import { addToCart } from '@/lib/cart';
import SizePickerDialog from '@/components/SizePickerDialog';

type ProductCardProps = {
  name: string;
  brand?: string | undefined;
  price: string;
  meta: string;
  rating: string;
  reviews: number;
  image: string;
  alt: string;
  tier?: string | undefined;
  href?: string;
  headingLevel?: 'h2' | 'h3';
  /** Rendu compact utilisé par la boutique mobile façon Figma. */
  compact?: boolean;
  /** Identifiant produit pour l'ajout rapide au panier. */
  productId?: string;
  sizes?: number[];
  variantIds?: Record<string, string> | undefined;
  hasColors?: boolean;
};

export default function ProductCard({
  name,
  brand,
  price,
  meta,
  rating,
  reviews,
  image,
  alt,
  tier,
  href,
  headingLevel = 'h3',
  compact = false,
  productId,
  sizes,
  variantIds,
  hasColors = false,
}: ProductCardProps) {
  const { t } = useLocale();
  const { user } = useAuth();
  const router = useRouter();
  const favorite = useIsFavorite(name);
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const Heading = headingLevel;

  function handleFavorite() {
    // Favoris réservés aux comptes : sans session, on renvoie vers la connexion.
    if (!user) {
      const target = `${window.location.pathname}${window.location.search}`;
      router.push(`/connexion?next=${encodeURIComponent(target)}`);
      return;
    }
    toggleFavorite(name);
  }

  function handleQuickAdd() {
    if (hasColors && href) {
      router.push(href);
      return;
    }
    if (productId && sizes?.length) setSizePickerOpen(true);
    else if (href) router.push(href);
  }

  function confirmQuickAdd(size: number) {
    setSizePickerOpen(false);
    if (!user) {
      const target = `${window.location.pathname}${window.location.search}`;
      router.push(`/connexion?next=${encodeURIComponent(target)}`);
      return;
    }
    const variantId = variantIds?.[String(size)];
    if (process.env.NEXT_PUBLIC_API_BASE_URL && !variantId) {
      if (href) router.push(href);
      return;
    }
    if (productId) addToCart(productId, size, 1, variantId);
  }

  return (
    <article className={`card${compact ? ' card--compact' : ''}`}>
      <div className={`card__media${imageLoaded ? '' : ' is-loading'}`}>
        {!imageLoaded ? (
          <span className="skeleton card__media__skeleton" aria-hidden="true" />
        ) : null}
        <CertifiedBadge tier={tier} />
        {href ? (
          <Link href={href} aria-label={name} tabIndex={-1}>
            <img
              src={image}
              alt={alt}
              width={291}
              height={291}
              loading="lazy"
              decoding="async"
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageLoaded(true)}
            />
          </Link>
        ) : (
          <img
            src={image}
            alt={alt}
            width={291}
            height={291}
            loading="lazy"
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageLoaded(true)}
          />
        )}
      </div>
      {compact ? (
        <>
          {brand ? <p className="card__brand">{brand}</p> : null}
          <Heading className="card__name">{href ? <Link href={href}>{name}</Link> : name}</Heading>
          <p className="card__meta">
            {meta.split('\n').map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </p>
          <div className="card__price-row">
            <p className="card__price">{price}</p>
            <p className="card__rating">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
              </svg>
              <span>
                {rating} ({reviews})
              </span>
            </p>
          </div>
          <div className="card__quick">
            <button
              type="button"
              aria-label={t(favorite ? 'product.removeFavorite' : 'product.addFavorite', { name })}
              onClick={handleFavorite}
            >
              <svg
                viewBox="0 0 24 24"
                fill={favorite ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={1.6}
                aria-hidden="true"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Partager"
              onClick={() => {
                const url = href ? `${window.location.origin}${href}` : window.location.href;
                if (navigator.share) navigator.share({ title: name, url }).catch(() => {});
                else navigator.clipboard?.writeText(url);
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                aria-hidden="true"
              >
                <path d="M12 15V3m0 0L8.5 6.5M12 3l3.5 3.5" />
                <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
              </svg>
            </button>
            <button type="button" aria-label="Ajouter au panier" onClick={handleQuickAdd}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                aria-hidden="true"
              >
                <path d="M5 7h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
            </button>
          </div>
          {href ? (
            <Link className="btn btn--solid card__order" href={href}>
              {t('product.commander')}
              <svg
                className="whatsapp-mark"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20.1 11.6a8.1 8.1 0 0 1-1.1 5.7A8.3 8.3 0 0 1 12 20.5a8.1 8.1 0 0 1-4.1-1.1L3 20.5l1.2-4.7a8.1 8.1 0 0 1-1.1-4.2 8.3 8.3 0 0 1 12.9-6.9 8.1 8.1 0 0 1 4.1 6.9z" />
                <path d="M9.3 8.9c.2-.4.4-.4.6-.4h.5c.2 0 .4 0 .5.3l.7 1.6c.1.2.1.4 0 .5l-.3.4c-.1.2-.2.3 0 .6.3.5.7 1 1.2 1.4.5.4 1 .7 1.6.9.2.1.4.1.5-.1l.5-.6c.1-.2.3-.2.5-.1l1.7.8c.2.1.3.2.3.4 0 .7-.3 1.4-.8 1.9-.5.5-1.2.8-1.9.7-1 0-1.9-.3-2.8-.7a7.8 7.8 0 0 1-2.4-1.9 7.8 7.8 0 0 1-1.4-2.1c-.4-1-.5-2-.2-2.8z" />
              </svg>
            </Link>
          ) : null}
        </>
      ) : (
        <>
          {brand ? <p className="card__brand">{brand}</p> : null}
          <button
            className={`card__fav${favorite ? ' is-fav' : ''}`}
            type="button"
            aria-label={t(favorite ? 'product.removeFavorite' : 'product.addFavorite', { name })}
            title={t(favorite ? 'product.removeFavorite' : 'product.addFavorite', { name })}
            aria-pressed={favorite}
            onClick={handleFavorite}
          >
            <svg
              viewBox="0 0 24 24"
              fill={favorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth={1.6}
              aria-hidden="true"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
          <Heading className="card__name">{href ? <Link href={href}>{name}</Link> : name}</Heading>
          <p className="card__price">{price}</p>
          <p className="card__meta">
            {meta.split('\n').map((line, i) => (
              <span key={i}>
                {line}
                {i === 0 ? <br /> : null}
              </span>
            ))}
          </p>
          <p className="card__rating">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
            </svg>
            <span>
              {rating} ({reviews})
            </span>
          </p>
        </>
      )}
      {sizePickerOpen && sizes ? (
        <SizePickerDialog
          sizes={sizes}
          onClose={() => setSizePickerOpen(false)}
          onConfirm={confirmQuickAdd}
        />
      ) : null}
    </article>
  );
}
