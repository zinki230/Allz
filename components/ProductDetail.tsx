"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { addToCart } from "@/lib/cart";
import { toggleFavorite, useIsFavorite } from "@/lib/favorites";
import { formatCfa, productSizesLabel, type Product } from "@/lib/catalog";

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
  const favorite = useIsFavorite(product.id);

  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const description = product.description?.[locale] ?? product.description?.fr ?? "";

  function requireSize(): number | null {
    if (size === null) {
      setError(t("product.pickSize"));
      return null;
    }
    setError(null);
    return size;
  }

  /** L'achat est réservé aux comptes : sans session, on passe par la connexion. */
  function requireAccount(): boolean {
    if (user) return true;
    const target = `${window.location.pathname}${window.location.search}`;
    router.push(`/connexion?next=${encodeURIComponent(target)}`);
    return false;
  }

  function handleAdd() {
    const chosen = requireSize();
    if (chosen === null || !requireAccount()) return;
    addToCart(product.id, chosen, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2500);
  }

  function handleBuy() {
    const chosen = requireSize();
    if (chosen === null || !requireAccount()) return;
    addToCart(product.id, chosen, quantity);
    router.push("/commande");
  }

  function handleFavorite() {
    if (!user) {
      const target = `${window.location.pathname}${window.location.search}`;
      router.push(`/connexion?next=${encodeURIComponent(target)}`);
      return;
    }
    toggleFavorite(product.id);
  }

  return (
    <div className="product-page">
      <Header variant="shop" />

      <main className="wrap product">
        <Link className="product__back" href="/boutique">
          <span className="product__back-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 5l-7 7 7 7" />
            </svg>
          </span>
          {t("product.back")}
        </Link>

        <div className="product__grid">
          <div className="product__gallery">
            <div className="product__media">
              <img src={gallery[index]} alt={product.alt} width={345} height={345} />
              {gallery.length > 1 ? (
                <div className="product__arrows">
                  <button
                    type="button"
                    className="product__arrow"
                    aria-label={t("product.back")}
                    onClick={() => setIndex((i) => (i - 1 + gallery.length) % gallery.length)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 5l-7 7 7 7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="product__arrow"
                    aria-label={t("product.seeMore")}
                    onClick={() => setIndex((i) => (i + 1) % gallery.length)}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              ) : null}
            </div>

            <div className="product__description">
              <h2 className="product__description-title">{t("product.description")}</h2>
              <p className="product__description-text">{description}</p>
            </div>
          </div>

          <div className="product__info">
            <h1 className="product__name">{product.name}</h1>

            <div className="product__rating">
              <span className="product__stars" aria-hidden="true">
                {Array.from({ length: 5 }, (_, i) => (
                  <svg key={i} viewBox="0 0 24 24" fill={i < Math.round(product.rating) ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.4}>
                    <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
                  </svg>
                ))}
              </span>
              <span>{t("product.reviews", { count: product.reviews })}</span>
            </div>

            <p className="product__price">{formatCfa(product.priceCfa)}</p>
            <p className="product__meta">
              {product.types.map(tv).join(" · ")} · {t("product.sizes")} {productSizesLabel(product)}
            </p>

            <div className="product__field">
              <div className="product__field-head">
                <span className="product__label">{t("product.size")}</span>
                <button
                  className={`product__fav${favorite ? " is-fav" : ""}`}
                  type="button"
                  aria-label={t("product.addFavorite", { name: product.name })}
                  aria-pressed={favorite}
                  onClick={handleFavorite}
                >
                  <svg viewBox="0 0 24 24" fill={favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </button>
              </div>
              <div className="product__sizes" role="group" aria-label={t("product.size")}>
                {product.sizes.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`product__size${size === value ? " is-active" : ""}`}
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
              <span className="product__label">{t("product.quantity")}</span>
              <div className="stepper">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label={`${t("product.quantity")} -`}
                >
                  −
                </button>
                <span aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  aria-label={`${t("product.quantity")} +`}
                >
                  +
                </button>
              </div>
            </div>

            <div className="product__promo">
              <p className="product__promo-title">{t("product.promoTitle")}</p>
              <p className="product__promo-text">{t("product.promoText")}</p>
            </div>

            {error ? (
              <p className="product__error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="product__actions">
              <button className="product__buy" type="button" onClick={handleBuy}>
                {t("product.buyNow")}
              </button>
              <button className="product__add" type="button" onClick={handleAdd}>
                {added ? t("product.added") : t("product.addToCart")}
              </button>
            </div>

            {user ? (
              <Link className="product__cart-link" href="/panier">
                {t("cart.title")}
              </Link>
            ) : (
              <Link
                className="product__cart-link"
                href={`/connexion?next=${encodeURIComponent(`/produit/${product.id}`)}`}
              >
                {t("product.loginToBuy")}
              </Link>
            )}
          </div>
        </div>

        {related.length ? (
          <section className="product__related" aria-labelledby="related-title">
            <h2 className="product__related-title" id="related-title">
              {t("product.alsoLike")}
            </h2>
            <div className="product__related-grid">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  name={item.name}
                  price={formatCfa(item.priceCfa)}
                  meta={`${item.types.map(tv).join(" · ")}\n${t("product.sizes")} ${productSizesLabel(item)}`}
                  rating={String(item.rating).replace(".", ",")}
                  reviews={item.reviews}
                  image={item.image}
                  alt={item.alt}
                  href={`/produit/${item.id}`}
                />
              ))}
              <Link className="product__more" href="/boutique">
                <span className="product__more-label">{t("product.seeMore")}</span>
                <span className="product__more-plus" aria-hidden="true">
                  +
                </span>
              </Link>
            </div>
          </section>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}
