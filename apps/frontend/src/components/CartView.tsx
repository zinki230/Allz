'use client';

import { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CertifiedBadge from '@/components/CertifiedBadge';
import { useLocale } from '@/components/LocaleProvider';
import { useCart, removeLine, setLineQuantity } from '@/lib/cart';
import { formatCfa, productSizesLabel, type Catalog } from '@/lib/catalog';
import WhatsAppMark from '@/components/WhatsAppMark';

export default function CartView({ catalog }: { catalog: Catalog }) {
  const { t, tv } = useLocale();
  const lines = useCart();
  // Mobile (maquette) : le bouton « Sélectionner » fait apparaître les
  // cases à cocher et les boutons de quantité/retrait.
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const items = lines
    .map((line) => {
      const product = catalog.products.find((item) => item.id === line.productId);
      return product ? { ...line, product } : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const subtotal = items.reduce((total, item) => total + item.product.priceCfa * item.quantity, 0);
  const deliveryFee = items.length ? catalog.checkout.deliveryFee : 0;
  // Les frais finaux sont confirmés par l'équipe sur WhatsApp.
  const total = subtotal + deliveryFee;

  function toggleSelected(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function removeSelected() {
    for (const item of items) {
      const key = `${item.productId}-${item.variantId ?? item.size}-${item.color ?? ''}`;
      if (selected.has(key)) removeLine(item.productId, item.size, item.variantId, item.color);
    }
    setSelected(new Set());
    setSelecting(false);
  }

  return (
    <div className="cart-page">
      <Header variant="shop" hideCart />
      <main className="wrap cart">
        <div className="cart__head">
          <h1 className="cart__title">
            <span className="cart__title-full">{t('cart.title')}</span>
            <span className="cart__title-short">{t('cart.mobileTitle')}</span>
          </h1>
          <button
            type="button"
            className={`cart__select-btn${selecting ? ' is-active' : ''}`}
            aria-pressed={selecting}
            onClick={() => {
              setSelecting((value) => !value);
              if (selecting) setSelected(new Set());
            }}
          >
            {selecting ? t('cart.done') : t('cart.select')}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              width={15}
              height={15}
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m8.5 12.2 2.4 2.4 4.6-5" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart__empty">
            <p>{t('cart.empty')}</p>
            <Link className="btn btn--solid" href="/boutique">
              {t('cart.emptyCta')}
            </Link>
          </div>
        ) : (
          <div className="cart__layout">
            <ul className="cart__list">
              {items.map((item) => {
                const key = `${item.productId}-${item.variantId ?? item.size}-${item.color ?? ''}`;
                const isSelected = selected.has(key);
                return (
                  <li
                    className={`cart-line${selecting ? ' is-selecting' : ''}${isSelected ? ' is-checked' : ''}`}
                    key={key}
                  >
                    {selecting ? (
                      <button
                        type="button"
                        className="cart-line__check"
                        aria-pressed={isSelected}
                        aria-label={`${t('cart.select')} ${item.product.name}`}
                        onClick={() => toggleSelected(key)}
                      >
                        {isSelected ? (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={3}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m5 13 4 4L19 7" />
                          </svg>
                        ) : null}
                      </button>
                    ) : null}
                    <span className="cart-line__media">
                      <img
                        className="cart-line__img"
                        src={
                          item.color
                            ? (item.product.colorVariants?.find(
                                (color) => color.name === item.color,
                              )?.images[0] ?? item.product.image)
                            : item.product.image
                        }
                        alt={item.product.alt}
                        width={96}
                        height={96}
                      />
                      <CertifiedBadge tier={item.product.tier} />
                    </span>
                    <div className="cart-line__info">
                      <Link className="cart-line__name" href={`/produit/${item.product.id}`}>
                        {item.product.name}
                      </Link>
                      <p className="cart-line__meta">
                        {t('product.sizes')} {productSizesLabel(item.product)}
                      </p>
                      <p className="cart-line__meta cart-line__meta--size">
                        {t('product.size')} {item.size} × {item.quantity}
                      </p>
                      {item.color ? (
                        <p className="cart-line__meta">
                          {t('product.color')} {tv(item.color)}
                        </p>
                      ) : null}
                      <div className="cart-line__price-row">
                        <p className="cart-line__price">
                          {formatCfa(item.product.priceCfa * item.quantity)}
                        </p>
                        <p className="cart-line__rating">
                          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" />
                          </svg>
                          <span>
                            {String(item.product.rating).replace('.', ',')} ({item.product.reviews})
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="cart-line__qty">
                      <div className="stepper stepper--small">
                        <button
                          type="button"
                          aria-label={`${t('cart.quantity', { name: item.product.name })} -`}
                          onClick={() =>
                            setLineQuantity(
                              item.productId,
                              item.size,
                              item.quantity - 1,
                              item.variantId,
                              item.color,
                            )
                          }
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`${t('cart.quantity', { name: item.product.name })} +`}
                          onClick={() =>
                            setLineQuantity(
                              item.productId,
                              item.size,
                              item.quantity + 1,
                              item.variantId,
                              item.color,
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cart-line__remove"
                        aria-label={t('cart.remove', { name: item.product.name })}
                        onClick={() =>
                          removeLine(item.productId, item.size, item.variantId, item.color)
                        }
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.8}
                          width={18}
                          height={18}
                          aria-hidden="true"
                        >
                          <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="cart__summary">
              <h2 className="cart__summary-title">{t('checkout.summary')}</h2>
              <dl className="totals">
                <div>
                  <dt>{t('cart.subtotal')}</dt>
                  <dd>{formatCfa(subtotal)}</dd>
                </div>
                <div>
                  <dt>{t('cart.delivery')}</dt>
                  <dd>{formatCfa(deliveryFee)}</dd>
                </div>
                <div className="totals__grand">
                  <dt>{t('cart.total')}</dt>
                  <dd>{formatCfa(total)}</dd>
                </div>
              </dl>
              <Link className="cart__checkout" href="/commande">
                Commander <WhatsAppMark />
              </Link>
              <Link className="cart__continue" href="/boutique">
                {t('cart.continue')}
              </Link>
              {selecting ? (
                <button
                  type="button"
                  className="cart__remove-selected"
                  disabled={selected.size === 0}
                  onClick={removeSelected}
                >
                  {t('cart.removeSelected')}
                </button>
              ) : null}
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
