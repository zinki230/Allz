'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import CertifiedBadge from '@/components/CertifiedBadge';
import { useLocale } from '@/components/LocaleProvider';
import { toggleFavorite, useIsFavorite } from '@/lib/favorites';
import { addToCart } from '@/lib/cart';

type ProductCardProps = {
  name: string;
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
};

export default function ProductCard({
  name,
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
}: ProductCardProps) {
  const { t } = useLocale();
  const { user } = useAuth();
  const router = useRouter();
  const favorite = useIsFavorite(name);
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

  return (
    <article className={`card${compact ? ' card--compact' : ''}`}>
      <div className="card__media">
        <CertifiedBadge tier={tier} />
        {href ? (
          <Link href={href} aria-label={name} tabIndex={-1}>
            <img src={image} alt={alt} width={291} height={291} loading="lazy" />
          </Link>
        ) : (
          <img src={image} alt={alt} width={291} height={291} loading="lazy" />
        )}
        {compact ? (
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
            <button
              type="button"
              aria-label="Ajouter au panier"
              onClick={() => {
                if (!user) {
                  const target = `${window.location.pathname}${window.location.search}`;
                  router.push(`/connexion?next=${encodeURIComponent(target)}`);
                  return;
                }
                if (productId && sizes?.length) addToCart(productId, sizes[0] as number, 1);
              }}
            >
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
        ) : null}
      </div>
      {compact ? (
        <>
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
        </>
      ) : (
        <>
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
    </article>
  );
}
