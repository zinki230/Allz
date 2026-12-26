'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import CertifiedBadge from '@/components/CertifiedBadge';
import { useLocale } from '@/components/LocaleProvider';
import { toggleFavorite, useIsFavorite } from '@/lib/favorites';
import WhatsAppMark from '@/components/WhatsAppMark';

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
          {href ? (
            <Link className="btn btn--solid card__order" href={href}>
              Commander <WhatsAppMark />
            </Link>
          ) : null}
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
          {href ? (
            <Link className="btn btn--solid card__order" href={href}>
              Commander <WhatsAppMark />
            </Link>
          ) : null}
        </>
      )}
    </article>
  );
}
