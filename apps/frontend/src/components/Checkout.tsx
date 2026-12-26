'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { useLocale } from '@/components/LocaleProvider';
import { clearCart, useCart } from '@/lib/cart';
import { CAMEROON_CITIES } from '@/lib/cities';
import { formatCfa, promoDiscount, type Catalog } from '@/lib/catalog';
import { getAccessToken } from '@/lib/session';

type Method = 'orange' | 'mobile';
type PaymentMode = 'mobile' | 'card';

export default function Checkout({ catalog }: { catalog: Catalog }) {
  const { t } = useLocale();
  const { user } = useAuth();
  const router = useRouter();
  const lines = useCart();

  const items = lines
    .map((line) => {
      const product = catalog.products.find((item) => item.id === line.productId);
      return product ? { ...line, product } : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const [names, setNames] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState<string>(CAMEROON_CITIES[0]);
  const [neighborhood, setNeighborhood] = useState('');
  const [method, setMethod] = useState<Method>('mobile');
  const [mode, setMode] = useState<PaymentMode>('mobile');
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '' });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  const subtotal = items.reduce((total, item) => total + item.product.priceCfa * item.quantity, 0);
  const fees = catalog.checkout.deliveryFee;
  const promo = catalog.checkout.promo;
  const discount = promoApplied ? promoDiscount(promo, subtotal) : 0;
  const total = Math.max(0, subtotal + fees - discount);

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!promo.code || code !== promo.code) {
      setPromoApplied(false);
      setPromoError(t('checkout.promoInvalid'));
      return;
    }
    if (subtotal < promo.minSubtotal) {
      setPromoApplied(false);
      setPromoError(t('checkout.promoMin', { amount: formatCfa(promo.minSubtotal) }));
      return;
    }
    setPromoError(null);
    setPromoApplied(true);
  }

  function removePromo() {
    setPromoApplied(false);
    setPromoInput('');
    setPromoError(null);
  }

  function validate(): string | null {
    if (names.trim().length < 2) return t('checkout.errorNames');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return t('checkout.errorEmail');
    if (!/^\+?[0-9 ()-]{8,}$/.test(phone.trim())) return t('checkout.errorPhone');
    if (!city) return 'Veuillez choisir une ville.';
    if (neighborhood.trim().length < 2) return 'Veuillez indiquer le quartier.';
    if (mode === 'card') {
      if (card.number.replace(/\s/g, '').length !== 16) return t('checkout.errorCardNumber');
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry.trim()))
        return t('checkout.errorCardExpiry');
      if (!/^\d{3,4}$/.test(card.cvv.trim())) return t('checkout.errorCardCvv');
      return null;
    }
    return null;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    if (mode === 'card') {
      setError('Le paiement par carte ne sera disponible qu’après l’intégration du prestataire.');
      return;
    }
    const token = getAccessToken();
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
    const orderItems = items.map((item) => ({
      variantId: item.variantId ?? item.product.variantIds?.[String(item.size)],
      quantity: item.quantity,
    }));
    if (!token || !baseUrl || orderItems.some((item) => !item.variantId)) {
      setError(
        'Votre session ou une variante de produit est indisponible. Reconnectez-vous puis réessayez.',
      );
      return;
    }
    setPending(true);
    const paymentLabel =
      method === 'orange' ? 'Orange Money (à confirmer)' : 'MTN MoMo (à confirmer)';
    try {
      const response = await fetch(`${baseUrl}/orders/web`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          items: orderItems,
          recipientName: names.trim(),
          phone: phone.trim(),
          email: email.trim(),
          city,
          neighborhood: neighborhood.trim(),
        }),
      });
      if (!response.ok) {
        setError(
          response.status === 400
            ? 'Vérifiez les produits disponibles et la zone de livraison.'
            : 'La commande n’a pas pu être enregistrée. Réessayez.',
        );
        setPending(false);
        return;
      }
      const created = (await response.json()) as {
        id: string;
        orderNumber: string;
        total: string | number;
        createdAt: string;
      };
      const receipt = {
        id: created.id,
        orderNumber: created.orderNumber,
        customer: names.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city,
        neighborhood: neighborhood.trim(),
        items: items.map((item) => ({
          name: item.product.name,
          size: item.size,
          quantity: item.quantity,
          price: item.product.priceCfa,
        })),
        subtotal,
        fees,
        discount,
        total: Number(created.total),
        payment: paymentLabel,
        date: created.createdAt,
      };
      try {
        window.localStorage.setItem('allz_last_order_v1', JSON.stringify(receipt));
      } catch {
        // Pas bloquant.
      }
      clearCart();
      router.push('/commande/resultat?statut=succes');
    } catch {
      setError('Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.');
      setPending(false);
    }
  }

  return (
    <div className="checkout-page">
      <Header variant="shop" />
      <main className="wrap checkout">
        <Link className="product__back" href="/panier">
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

        <div className="checkout__panel">
          <h1 className="checkout__title">{t('checkout.title')}</h1>

          {items.length === 0 ? (
            <div className="checkout__empty">
              <p>{t('checkout.empty')}</p>
              <Link className="btn btn--solid" href="/boutique">
                {t('checkout.emptyCta')}
              </Link>
            </div>
          ) : (
            <form className="checkout__grid" onSubmit={handleSubmit} noValidate>
              <div className="checkout__fields">
                <div className="pay-tabs" role="tablist" aria-label={t('checkout.method')}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'mobile'}
                    className={`pay-tabs__tab${mode === 'mobile' ? ' is-active' : ''}`}
                    onClick={() => setMode('mobile')}
                  >
                    {t('checkout.mobileTab')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'card'}
                    className={`pay-tabs__tab${mode === 'card' ? ' is-active' : ''}`}
                    onClick={() => setMode('card')}
                  >
                    {t('checkout.cardTab')}
                  </button>
                </div>

                <label className="checkout__label" htmlFor="checkout-names">
                  {t('checkout.names')}
                </label>
                <input
                  id="checkout-names"
                  className="checkout__input"
                  value={names}
                  onChange={(event) => setNames(event.target.value)}
                  placeholder={t('checkout.namesPlaceholder')}
                  autoComplete="name"
                />

                <label className="checkout__label" htmlFor="checkout-email">
                  {t('checkout.email')}
                </label>
                <input
                  id="checkout-email"
                  className="checkout__input"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t('checkout.emailPlaceholder')}
                  autoComplete="email"
                />

                <label className="checkout__label" htmlFor="checkout-phone">
                  {t('checkout.phone')}
                </label>
                <input
                  id="checkout-phone"
                  className="checkout__input"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder={t('checkout.phonePlaceholder')}
                  autoComplete="tel"
                />

                <label className="checkout__label" htmlFor="checkout-city">
                  Ville
                </label>
                <select
                  id="checkout-city"
                  className="checkout__input"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                >
                  {CAMEROON_CITIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <label className="checkout__label" htmlFor="checkout-neighborhood">
                  Quartier
                </label>
                <input
                  id="checkout-neighborhood"
                  className="checkout__input"
                  value={neighborhood}
                  onChange={(event) => setNeighborhood(event.target.value)}
                  placeholder="Ex. Bastos"
                />

                {mode === 'card' ? (
                  <div className="card-fields">
                    <label className="checkout__label" htmlFor="checkout-card-number">
                      {t('checkout.cardNumber')}
                    </label>
                    <input
                      id="checkout-card-number"
                      className="checkout__input"
                      inputMode="numeric"
                      value={card.number}
                      onChange={(event) =>
                        setCard({
                          ...card,
                          number: event.target.value
                            .replace(/\D/g, '')
                            .slice(0, 16)
                            .replace(/(.{4})/g, '$1 ')
                            .trim(),
                        })
                      }
                      placeholder="0000 0000 0000 0000"
                      autoComplete="cc-number"
                    />
                    <div className="card-fields__row">
                      <label className="checkout__label" htmlFor="checkout-card-expiry">
                        {t('checkout.cardExpiry')}
                        <input
                          id="checkout-card-expiry"
                          className="checkout__input"
                          inputMode="numeric"
                          value={card.expiry}
                          onChange={(event) => {
                            const digits = event.target.value.replace(/\D/g, '').slice(0, 4);
                            const formatted =
                              digits.length > 2
                                ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                                : digits;
                            setCard({ ...card, expiry: formatted });
                          }}
                          placeholder={t('checkout.cardExpiryPlaceholder')}
                          autoComplete="cc-exp"
                        />
                      </label>
                      <label className="checkout__label" htmlFor="checkout-card-cvv">
                        {t('checkout.cardCvv')}
                        <input
                          id="checkout-card-cvv"
                          className="checkout__input"
                          inputMode="numeric"
                          value={card.cvv}
                          onChange={(event) =>
                            setCard({
                              ...card,
                              cvv: event.target.value.replace(/\D/g, '').slice(0, 4),
                            })
                          }
                          placeholder="CVV"
                          autoComplete="cc-csc"
                        />
                      </label>
                    </div>
                  </div>
                ) : null}

                {mode === 'mobile' ? (
                  <>
                    <span className="checkout__label">{t('checkout.method')}</span>
                    <div className="methods" role="radiogroup" aria-label={t('checkout.method')}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={method === 'orange'}
                        className={`method method--orange${method === 'orange' ? ' is-active' : ''}`}
                        onClick={() => setMethod('orange')}
                      >
                        <img src="/images/orange-money.jpg" alt="" width={65} height={65} />
                        <span>{t('checkout.orangeMoney')}</span>
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={method === 'mobile'}
                        className={`method method--mobile${method === 'mobile' ? ' is-active' : ''}`}
                        onClick={() => setMethod('mobile')}
                      >
                        <img src="/images/mtn-momo.jpg" alt="" width={63} height={63} />
                        <span>{t('checkout.mobileMoney')}</span>
                      </button>
                    </div>
                  </>
                ) : null}

                {error ? (
                  <p className="checkout__error" role="alert">
                    {error}
                  </p>
                ) : null}
              </div>

              <aside className="checkout__summary">
                <h2 className="checkout__summary-title">{t('checkout.summary')}</h2>
                <div className="promo">
                  <label className="promo__label" htmlFor="checkout-promo">
                    {t('checkout.promoLabel')}
                  </label>
                  {promoApplied ? (
                    <p className="promo__applied">
                      <span>
                        {promo.code} · −{promo.percent}%
                      </span>
                      <button type="button" className="promo__remove" onClick={removePromo}>
                        {t('checkout.promoRemove')}
                      </button>
                    </p>
                  ) : (
                    <div className="promo__row">
                      <input
                        id="checkout-promo"
                        className="promo__input"
                        value={promoInput}
                        onChange={(event) => setPromoInput(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            applyPromo();
                          }
                        }}
                        placeholder={t('checkout.promoPlaceholder')}
                        autoComplete="off"
                      />
                      <button className="promo__apply" type="button" onClick={applyPromo}>
                        {t('checkout.promoApply')}
                      </button>
                    </div>
                  )}
                  {promoError ? (
                    <p className="promo__error" role="alert">
                      {promoError}
                    </p>
                  ) : null}
                </div>
                <ul className="checkout__items">
                  {items.map((item) => (
                    <li key={`${item.productId}-${item.size}`}>
                      <span>
                        {item.product.name} · {t('product.size')} {item.size} × {item.quantity}
                      </span>
                      <span>{formatCfa(item.product.priceCfa * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="totals">
                  <div>
                    <dt>{t('checkout.price')}</dt>
                    <dd>{formatCfa(subtotal)}</dd>
                  </div>
                  <div>
                    <dt>{t('checkout.fees')}</dt>
                    <dd>{formatCfa(fees)}</dd>
                  </div>
                  <div>
                    <dt>{t('checkout.discount')}</dt>
                    <dd>{formatCfa(discount)}</dd>
                  </div>
                  <div className="totals__grand">
                    <dt>{t('checkout.total')}</dt>
                    <dd>{formatCfa(total)}</dd>
                  </div>
                </dl>
                <button className="checkout__pay" type="submit" disabled={pending}>
                  {pending ? t('checkout.paying') : t('checkout.pay')}
                </button>
              </aside>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
