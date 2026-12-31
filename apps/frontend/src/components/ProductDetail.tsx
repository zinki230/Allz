'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import CertifiedBadge from '@/components/CertifiedBadge';
import ProductCard from '@/components/ProductCard';
import ProductImageViewer from '@/components/ProductImageViewer';
import SizePickerDialog from '@/components/SizePickerDialog';
import { useAuth } from '@/components/AuthProvider';
import WhatsAppMark from '@/components/WhatsAppMark';
import { useLocale } from '@/components/LocaleProvider';
import { addToCart, removeProductFromCart, useCart } from '@/lib/cart';
import ReviewForm from '@/components/ReviewForm';
import { toggleFavorite, useIsFavorite } from '@/lib/favorites';
import { formatCfa, productSizesLabel, type Product } from '@/lib/catalog';

export default function ProductDetail({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const { locale, t, tv } = useLocale();
  const { user } = useAuth();
  const router = useRouter();
  const favorite = useIsFavorite(product.name);
  const cartLines = useCart();
  const inCart = cartLines.some((line) => line.productId === product.id);

  const fallbackGallery = product.gallery?.length ? product.gallery : [product.image];
  const colorVariants = product.colorVariants ?? [];
  const [selectedColor, setSelectedColor] = useState<string | null>(colorVariants[0]?.name ?? null);
  const selectedColorVariant = colorVariants.find((color) => color.name === selectedColor);
  const gallery = selectedColorVariant?.images.length
    ? selectedColorVariant.images
    : fallbackGallery;
  const [index, setIndex] = useState(0);
  const [imageRatio, setImageRatio] = useState(1);
  const [imageOpen, setImageOpen] = useState(false);
  const galleryTrack = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<number | null>(null);
  const [sizeAction, setSizeAction] = useState<'add' | 'buy' | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [actionsHidden, setActionsHidden] = useState(false);
  const relatedRef = useRef<HTMLElement | null>(null);

  const description = product.description?.[locale] ?? product.description?.fr ?? '';

  function selectImage(next: number) {
    const track = galleryTrack.current;
    if (!track) return;
    setIndex(next);
    track.scrollTo({ left: next * track.clientWidth, behavior: 'auto' });
  }

  function selectColor(color: string) {
    setSelectedColor(color);
    setIndex(0);
    galleryTrack.current?.scrollTo({ left: 0, behavior: 'auto' });
  }

  function selectedVariantId(sizeValue: number) {
    const colorKey = selectedColor?.toLocaleLowerCase();
    if (colorKey && colorVariants.length > 0)
      return product.variantIdsByColor?.[colorKey]?.[String(sizeValue)];
    return product.variantIds?.[String(sizeValue)];
  }

  /** L'achat est réservé aux comptes : sans session, on passe par la connexion. */
  function requireAccount(): boolean {
    if (user) return true;
    const target = `${window.location.pathname}${window.location.search}`;
    router.push(`/connexion?next=${encodeURIComponent(target)}`);
    return false;
  }

  function handleAdd() {
    if (inCart) {
      if (!requireAccount()) return;
      removeProductFromCart(product.id);
      setError(null);
      return;
    }
    if (size === null) {
      setSizeAction('add');
      return;
    }
    addChosen(size);
  }

  function addChosen(chosen: number) {
    if (!requireAccount()) return;
    setError(null);
    const variantId = selectedVariantId(chosen);
    if (process.env.NEXT_PUBLIC_API_BASE_URL && !variantId) {
      setError(t('product.sizeDialogUnavailable'));
      return;
    }
    addToCart(product.id, chosen, quantity, variantId, selectedColor ?? undefined);
  }

  function handleBuy() {
    if (size === null) {
      setSizeAction('buy');
      return;
    }
    buyChosen(size);
  }

  function buyChosen(chosen: number) {
    if (!requireAccount()) return;
    setError(null);
    const variantId = selectedVariantId(chosen);
    if (!variantId) {
      setError('Cette pointure n’est pas disponible à la commande.');
      return;
    }
    const alreadyInCart = cartLines.some((line) =>
      line.variantId
        ? line.variantId === variantId
        : line.productId === product.id &&
          line.size === chosen &&
          line.color?.toLocaleLowerCase() === selectedColor?.toLocaleLowerCase(),
    );
    if (cartLines.length > 1) {
      if (!alreadyInCart)
        addToCart(product.id, chosen, quantity, variantId, selectedColor ?? undefined);
      router.push('/panier');
      return;
    }
    if (!alreadyInCart)
      addToCart(product.id, chosen, quantity, variantId, selectedColor ?? undefined);
    const params = new URLSearchParams({
      productId: product.id,
      variantId,
      size: String(chosen),
      quantity: String(quantity),
    });
    if (selectedColor) params.set('color', selectedColor);
    router.push(`/commande?${params.toString()}`);
  }

  /** Partage natif (Web Share API) avec repli : copie du lien dans le presse-papiers. */
  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text: product.name, url });
        return;
      } catch {
        // Partage annulé par l'utilisateur : on ne copie pas le lien à sa place.
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShared(true);
      window.setTimeout(() => setShared(false), 2500);
    } catch {
      setError(t('product.shareError'));
    }
  }

  function handleFavorite() {
    if (!user) {
      const target = `${window.location.pathname}${window.location.search}`;
      router.push(`/connexion?next=${encodeURIComponent(target)}`);
      return;
    }
    toggleFavorite(product.name);
  }

  useEffect(() => {
    if (!window.matchMedia('(max-width: 720px)').matches) return;
    const node = relatedRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => setActionsHidden(entries[0]?.isIntersecting ?? false),
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="product-page">
      <Header variant="shop" hideSearch />

      <main className="wrap product">
        <Link className="product__back" href="/boutique">
          <span className="product__back-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 5l-7 7 7 7" />
            </svg>
          </span>
          {t('product.back')}
        </Link>

        <div className="product__grid">
          <div className="product__gallery">
            <div className="product__media">
              <div
                className="product__media-frame"
                ref={galleryTrack}
                style={{ aspectRatio: imageRatio }}
                onScroll={(event) => {
                  const track = event.currentTarget;
                  if (track.clientWidth) {
                    setIndex(
                      Math.max(
                        0,
                        Math.min(
                          gallery.length - 1,
                          Math.round(track.scrollLeft / track.clientWidth),
                        ),
                      ),
                    );
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                    event.preventDefault();
                    selectImage(
                      Math.max(
                        0,
                        Math.min(gallery.length - 1, index + (event.key === 'ArrowRight' ? 1 : -1)),
                      ),
                    );
                  }
                }}
              >
                {gallery.map((src, i) => (
                  <button
                    key={`${src}-${i}`}
                    type="button"
                    className="product__media-open"
                    aria-label="Agrandir l'image"
                    onClick={() => {
                      selectImage(i);
                      setImageOpen(true);
                    }}
                  >
                    <img
                      src={src}
                      alt={product.alt}
                      width={1500}
                      height={1500}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      fetchPriority={i === 0 ? 'high' : 'auto'}
                      draggable={false}
                      onLoad={(event) => {
                        const image = event.currentTarget;
                        if (i === 0 && image.naturalWidth && image.naturalHeight) {
                          setImageRatio(image.naturalWidth / image.naturalHeight);
                        }
                      }}
                    />
                  </button>
                ))}
              </div>
              {gallery.length > 1 && (
                <div className="product__gallery-position" aria-live="polite">
                  {index + 1} / {gallery.length}
                </div>
              )}
            </div>
            {colorVariants.length > 0 && (
              <div className="product__color-picker" role="group" aria-label={t('product.color')}>
                <span className="product__color-label">
                  {t('product.color')}{' '}
                  {selectedColorVariant?.hex ? (
                    <span
                      className="product__color-dot"
                      style={{
                        backgroundColor: selectedColorVariant.hex,
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        display: 'inline-block',
                        verticalAlign: 'middle',
                        border: '1px solid rgba(0,0,0,.2)',
                      }}
                      aria-hidden="true"
                    />
                  ) : null}
                  <strong>{selectedColor ? tv(selectedColor) : ''}</strong>
                </span>
                <div className="product__color-options">
                  {colorVariants.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      className="product__color-swatch"
                      aria-label={tv(color.name)}
                      aria-pressed={selectedColor === color.name}
                      onClick={() => selectColor(color.name)}
                    >
                      <span style={{ backgroundColor: color.hex }} />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {gallery.length > 1 && (
              <div
                className="product__thumbnails"
                role="group"
                aria-label={t('product.imageGallery')}
              >
                {gallery.map((src, i) => (
                  <button
                    type="button"
                    key={`${src}-${i}`}
                    aria-label={`${t('product.imageGallery')} ${i + 1}`}
                    aria-pressed={index === i}
                    onClick={() => selectImage(i)}
                  >
                    <img src={src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            {product.video && (
              <video
                className="product__video"
                src={product.video}
                poster={product.image}
                controls
                playsInline
                preload="none"
              />
            )}
          </div>

          <div className="product__info">
            <div className="product__title-row">
              <h1 className="product__name">{product.name}</h1>
              {product.brand ? <p className="product__brand">{product.brand}</p> : null}
              <CertifiedBadge tier={product.tier} />
            </div>

            <div className="product__rating">
              <span className="product__stars" aria-hidden="true">
                {Array.from({ length: 5 }, (_, i) => (
                  <svg
                    key={i}
                    viewBox="0 0 24 24"
                    fill={i < Math.round(product.rating) ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth={1.4}
                  >
                    <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
                  </svg>
                ))}
              </span>
              <span>{t('product.reviews', { count: product.reviews })}</span>
            </div>

            <p className="product__price">{formatCfa(product.priceCfa)}</p>
            <p className="product__meta">
              {[...product.categories, ...product.types].map(tv).join(' · ')} · {t('product.sizes')}{' '}
              {productSizesLabel(product)}
            </p>

            <div className="product__description">
              <h2 className="product__description-title">{t('product.description')}</h2>
              <p className="product__description-text">{description}</p>
            </div>

            <div className="product__field">
              <div className="product__field-head">
                <span className="product__label">{t('product.size')}</span>
                <div className="product__field-tools">
                  <button
                    className={`product__share${shared ? ' is-done' : ''}`}
                    type="button"
                    aria-label={t('product.share', { name: product.name })}
                    title={t('product.share', { name: product.name })}
                    onClick={handleShare}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.7}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 15V3m0 0L8.5 6.5M12 3l3.5 3.5" />
                      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
                    </svg>
                  </button>
                  <button
                    className={`product__fav${favorite ? ' is-fav' : ''}`}
                    type="button"
                    aria-label={t(favorite ? 'product.removeFavorite' : 'product.addFavorite', {
                      name: product.name,
                    })}
                    title={t(favorite ? 'product.removeFavorite' : 'product.addFavorite', {
                      name: product.name,
                    })}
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
                </div>
              </div>
              <span className="visually-hidden" role="status" aria-live="polite">
                {shared ? t('product.linkCopied') : ''}
              </span>
              <div className="product__sizes" role="group" aria-label={t('product.size')}>
                {product.sizes.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`product__size${size === value ? ' is-active' : ''}`}
                    aria-pressed={size === value}
                    onClick={() => {
                      setSize(value);
                      setError(null);
                    }}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="product__field">
              <span className="product__label">{t('product.quantity')}</span>
              <div className="stepper">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label={`${t('product.quantity')} -`}
                >
                  −
                </button>
                <span aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  aria-label={`${t('product.quantity')} +`}
                >
                  +
                </button>
              </div>
            </div>

            <div className={`product__actions${actionsHidden ? ' product__actions--hidden' : ''}`}>
              {error ? (
                <p className="product__error" role="alert">
                  {error}
                </p>
              ) : null}
              {/* Mobile (maquette) : retrait en contour + achat plein, empilés.
                  Sur desktop, l'ordre et le style restent inchangés. */}
              <button
                className={`product__add${inCart ? ' is-in-cart' : ''}`}
                type="button"
                onClick={handleAdd}
              >
                {inCart ? t('product.removeFromCart') : t('product.addToCart')}
              </button>
              <button className="product__buy" type="button" onClick={handleBuy}>
                {t('product.commander')} <WhatsAppMark />
              </button>
            </div>

            <div className="product__promo">
              <p className="product__promo-title">{t('product.promoTitle')}</p>
              <p className="product__promo-text">{t('product.promoText')}</p>
            </div>

            {user ? <ReviewForm productId={product.id} /> : null}

            {user ? (
              <Link className="product__cart-link" href="/panier">
                {t('cart.title')}
              </Link>
            ) : (
              <Link
                className="product__cart-link"
                href={`/connexion?next=${encodeURIComponent(`/produit/${product.id}`)}`}
              >
                {t('product.loginToBuy')}
              </Link>
            )}
          </div>
        </div>

        {related.length ? (
          <section className="product__related" ref={relatedRef} aria-labelledby="related-title">
            <h2 className="product__related-title" id="related-title">
              {t('product.alsoLike')}
            </h2>
            <div className="product__related-grid">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  name={item.name}
                  brand={item.brand}
                  price={formatCfa(item.priceCfa)}
                  meta={`${item.types.map(tv).join(' · ')}\n${t('product.sizes')} ${productSizesLabel(item)}`}
                  rating={String(item.rating).replace('.', ',')}
                  reviews={item.reviews}
                  image={item.image}
                  alt={item.alt}
                  tier={item.tier}
                  compact
                  href={`/produit/${item.id}`}
                  productId={item.id}
                  sizes={item.sizes}
                  variantIds={item.variantIds}
                  hasColors={Boolean(item.colorVariants?.length)}
                />
              ))}
              <Link className="product__more" href="/boutique">
                <span className="product__more-label">{t('product.seeMore')}</span>
                <span className="product__more-plus" aria-hidden="true">
                  +
                </span>
              </Link>
            </div>
          </section>
        ) : null}
      </main>

      {sizeAction ? (
        <SizePickerDialog
          sizes={product.sizes}
          onClose={() => setSizeAction(null)}
          onConfirm={(chosen) => {
            const action = sizeAction;
            setSize(chosen);
            setSizeAction(null);
            if (action === 'add') addChosen(chosen);
            else buyChosen(chosen);
          }}
        />
      ) : null}
      {imageOpen ? (
        <ProductImageViewer
          images={gallery}
          name={product.name}
          initialIndex={index}
          onIndexChange={selectImage}
          onClose={() => setImageOpen(false)}
        />
      ) : null}
    </div>
  );
}
