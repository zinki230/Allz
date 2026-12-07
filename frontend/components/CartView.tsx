"use client";

import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLocale } from "@/components/LocaleProvider";
import { useCart, removeLine, setLineQuantity } from "@/lib/cart";
import { formatCfa, type Catalog } from "@/lib/catalog";

export default function CartView({ catalog }: { catalog: Catalog }) {
  const { t } = useLocale();
  const lines = useCart();

  const items = lines
    .map((line) => {
      const product = catalog.products.find((item) => item.id === line.productId);
      return product ? { ...line, product } : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const subtotal = items.reduce(
    (total, item) => total + item.product.priceCfa * item.quantity,
    0
  );
  const deliveryFee = items.length ? catalog.checkout.deliveryFee : 0;
  // Le code promo s'applique au moment du paiement (/commande).
  const total = subtotal + deliveryFee;

  return (
    <div className="cart-page">
      <Header variant="shop" />
      <main className="wrap cart">
        <h1 className="cart__title">{t("cart.title")}</h1>

        {items.length === 0 ? (
          <div className="cart__empty">
            <p>{t("cart.empty")}</p>
            <Link className="btn btn--solid" href="/boutique">
              {t("cart.emptyCta")}
            </Link>
          </div>
        ) : (
          <div className="cart__layout">
            <ul className="cart__list">
              {items.map((item) => (
                <li className="cart-line" key={`${item.productId}-${item.size}`}>
                  <img
                    className="cart-line__img"
                    src={item.product.image}
                    alt={item.product.alt}
                    width={96}
                    height={96}
                  />
                  <div className="cart-line__info">
                    <Link className="cart-line__name" href={`/produit/${item.product.id}`}>
                      {item.product.name}
                    </Link>
                    <p className="cart-line__meta">
                      {t("product.size")} {item.size}
                    </p>
                    <p className="cart-line__price">{formatCfa(item.product.priceCfa)}</p>
                  </div>
                  <div className="cart-line__qty">
                    <div className="stepper stepper--small">
                      <button
                        type="button"
                        aria-label={`${t("cart.quantity", { name: item.product.name })} -`}
                        onClick={() =>
                          setLineQuantity(item.productId, item.size, item.quantity - 1)
                        }
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`${t("cart.quantity", { name: item.product.name })} +`}
                        onClick={() =>
                          setLineQuantity(item.productId, item.size, item.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="cart-line__remove"
                      aria-label={t("cart.remove", { name: item.product.name })}
                      onClick={() => removeLine(item.productId, item.size)}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} width={18} height={18} aria-hidden="true">
                        <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="cart__summary">
              <h2 className="cart__summary-title">{t("checkout.summary")}</h2>
              <dl className="totals">
                <div>
                  <dt>{t("cart.subtotal")}</dt>
                  <dd>{formatCfa(subtotal)}</dd>
                </div>
                <div>
                  <dt>{t("cart.delivery")}</dt>
                  <dd>{formatCfa(deliveryFee)}</dd>
                </div>
                <div className="totals__grand">
                  <dt>{t("cart.total")}</dt>
                  <dd>{formatCfa(total)}</dd>
                </div>
              </dl>
              <Link className="cart__checkout" href="/commande">
                {t("cart.checkout")}
              </Link>
              <Link className="cart__continue" href="/boutique">
                {t("cart.continue")}
              </Link>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
