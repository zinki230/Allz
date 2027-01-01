'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { useLocale } from '@/components/LocaleProvider';
import { clearCart, useCart } from '@/lib/cart';
import { getAccessToken } from '@/lib/session';
import { CAMEROON_CITIES } from '@/lib/cities';
import { formatCfa, type Catalog } from '@/lib/catalog';
import WhatsAppMark from '@/components/WhatsAppMark';

type SavedCheckout = {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  neighborhood?: string;
};

function checkoutStorageKey(userId?: string) {
  return `allz_checkout_v1:${userId || 'guest'}`;
}

export default function Checkout({
  catalog,
  initialOrder,
}: {
  catalog: Catalog;
  initialOrder?: { productId: string; variantId: string; size: number; quantity: number };
}) {
  const { t, tv } = useLocale();
  const { user, isReady } = useAuth();
  const lines = useCart();
  const activeLines = initialOrder ? [initialOrder] : lines;
  const items = activeLines
    .map((line) => {
      const product = catalog.products.find((item) => item.id === line.productId);
      return product ? { ...line, product } : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const isDirectOrder = Boolean(initialOrder);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState<string>(CAMEROON_CITIES[0]);
  const [neighborhood, setNeighborhood] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [whatsAppUrl, setWhatsAppUrl] = useState('');
  const subtotal = items.reduce((sum, item) => sum + item.product.priceCfa * item.quantity, 0);

  useEffect(() => {
    if (!user) return;
    setEmail((current) => current || user.email);
    setName((current) => current || user.name);
  }, [user]);

  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    const applySaved = (saved: SavedCheckout) => {
      if (cancelled) return;
      if (saved.name?.trim()) setName(saved.name.trim());
      if (saved.email?.trim()) setEmail(saved.email.trim());
      if (saved.phone?.trim()) setPhone(saved.phone.trim());
      if (
        saved.city?.trim() &&
        (CAMEROON_CITIES as readonly string[]).includes(saved.city.trim())
      )
        setCity(saved.city.trim());
      if (saved.neighborhood?.trim()) setNeighborhood(saved.neighborhood.trim());
    };
    const storageKey = checkoutStorageKey(user?.id);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) applySaved(JSON.parse(raw) as SavedCheckout);
    } catch {
      // Stockage local indisponible.
    }
    async function loadLastOrder() {
      const token = getAccessToken();
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
      if (!token || !baseUrl || cancelled) return;
      try {
        const response = await fetch(`${baseUrl}/orders/mine`, {
          headers: { authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!response.ok) return;
        const orders = (await response.json()) as Array<{
          guestName?: string | null;
          guestPhone?: string | null;
          guestEmail?: string | null;
          shippingAddress?: { city?: string; neighborhood?: string } | null;
        }>;
        const last = orders.find(
          (order) =>
            order.shippingAddress &&
            typeof order.shippingAddress === 'object' &&
            (order.guestPhone || order.guestName),
        );
        if (!last || cancelled) return;
        applySaved({
          ...(last.guestName ? { name: last.guestName } : {}),
          ...(last.guestEmail || user?.email ? { email: last.guestEmail ?? user?.email ?? '' } : {}),
          ...(last.guestPhone ? { phone: last.guestPhone } : {}),
          ...(last.shippingAddress?.city ? { city: last.shippingAddress.city } : {}),
          ...(last.shippingAddress?.neighborhood
            ? { neighborhood: last.shippingAddress.neighborhood }
            : {}),
        });
      } catch {
        // Le préremplissage local reste disponible.
      }
    }
    void loadLastOrder();
    return () => {
      cancelled = true;
    };
  }, [isReady, user?.id, user?.email]);

  function resolveVariantId(item: (typeof items)[number]): string | undefined {
    const explicit = item.variantId?.trim();
    if (explicit) return explicit;

    const sizeKey = Object.keys(item.product.variantIds ?? {}).find(
      (key) => Number(key) === item.size,
    );
    const sizeVariantId = sizeKey ? item.product.variantIds?.[sizeKey] : undefined;
    const colorKey = item.color?.trim().toLocaleLowerCase();
    if (colorKey) {
      const variantsByColor = item.product.variantIdsByColor ?? {};
      const matchingColor = Object.keys(variantsByColor).find(
        (key) => key.trim().toLocaleLowerCase() === colorKey,
      );
      if (matchingColor) {
        const colorSizes = variantsByColor[matchingColor] ?? {};
        const matchingSize = Object.keys(colorSizes).find((key) => Number(key) === item.size);
        if (matchingSize && colorSizes[matchingSize]) return colorSizes[matchingSize];
      }
    }
    return sizeVariantId;
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (
      name.trim().length < 2 ||
      !/^\+?[0-9 ()-]{8,}$/.test(phone.trim()) ||
      neighborhood.trim().length < 2
    ) {
      setError('Renseignez votre nom, un numéro WhatsApp valide et votre quartier.');
      return;
    }
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
    const merged = new Map<string, number>();
    let missingVariant = false;
    for (const item of items) {
      const variantId = resolveVariantId(item);
      if (!variantId) {
        missingVariant = true;
        continue;
      }
      merged.set(variantId, (merged.get(variantId) ?? 0) + item.quantity);
    }
    const orderItems = [...merged.entries()].map(([variantId, quantity]) => ({
      variantId,
      quantity,
    }));
    if (
      !baseUrl ||
      !items.length ||
      items.length !== activeLines.length ||
      missingVariant ||
      orderItems.length === 0
    ) {
      setError(
        'Un article ou une variante n’est plus disponible. Actualisez le panier et réessayez.',
      );
      return;
    }
    setPending(true);
    const token = getAccessToken();
    try {
      const authenticated = Boolean(token);
      const url = authenticated ? `${baseUrl}/orders/web` : `${baseUrl}/orders/web-whatsapp`;
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (token) headers.authorization = `Bearer ${token}`;
      const body = authenticated
        ? {
            items: orderItems,
            recipientName: name.trim(),
            phone: phone.trim(),
            ...(email.trim() ? { email: email.trim() } : {}),
            city,
            neighborhood: neighborhood.trim(),
          }
        : {
            items: orderItems,
            guestName: name.trim(),
            guestPhone: phone.trim(),
            ...(email.trim() ? { guestEmail: email.trim() } : {}),
            city,
            neighborhood: neighborhood.trim(),
          };
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        let message =
          'La commande n’a pas pu être enregistrée. Vérifiez les produits et réessayez.';
        try {
          const body = (await response.json()) as { message?: string | string[] };
          if (Array.isArray(body.message)) message = body.message.join(' ');
          else if (typeof body.message === 'string' && body.message.trim()) message = body.message;
        } catch {
          // ignore parse errors
        }
        throw new Error(message);
      }
      const result = (await response.json()) as { whatsAppUrl: string | null };
      if (!result.whatsAppUrl)
        throw new Error(
          'La commande est enregistrée, mais le numéro WhatsApp du magasin manque de configuration.',
        );
      if (!isDirectOrder) await clearCart();
      try {
        window.localStorage.setItem(
          checkoutStorageKey(user?.id),
          JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            city,
            neighborhood: neighborhood.trim(),
          }),
        );
      } catch {
        // Le stockage local est facultatif.
      }
      setWhatsAppUrl(result.whatsAppUrl);
      // Navigate in the current tab so browsers do not block WhatsApp after the API request.
      window.location.assign(result.whatsAppUrl);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Impossible de joindre le serveur. Réessayez.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="checkout-page">
      <Header variant="shop" />
      <main className="wrap checkout">
        <Link className="product__back" href="/panier">
          ← {t('product.back')}
        </Link>
        <div className="checkout__panel">
          <h1 className="checkout__title">Commander via WhatsApp</h1>
          {whatsAppUrl ? (
            <div className="checkout__empty">
              <p>
                Votre demande est enregistrée. Ouvrez WhatsApp pour confirmer la commande avec Allz.
              </p>
              <a className="btn btn--solid" href={whatsAppUrl} target="_blank" rel="noreferrer">
                Continuer sur WhatsApp
              </a>
            </div>
          ) : items.length === 0 ? (
            <div className="checkout__empty">
              <p>Votre panier est vide.</p>
              <Link className="btn btn--solid" href="/boutique">
                Voir la boutique
              </Link>
            </div>
          ) : (
            <form className="checkout__grid" onSubmit={(event) => void submit(event)}>
              <div className="checkout__fields">
                <p>
                  Transmettez vos coordonnées. Le magasin confirmera le stock, les frais de
                  livraison et le montant final sur WhatsApp.
                </p>
                <label className="checkout__label" htmlFor="order-name">
                  Nom complet
                </label>
                <input
                  id="order-name"
                  className="checkout__input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                />
                <label className="checkout__label" htmlFor="order-email">
                  E-mail
                </label>
                <input
                  id="order-email"
                  className="checkout__input"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                />
                <label className="checkout__label" htmlFor="order-phone">
                  Votre numéro WhatsApp
                </label>
                <input
                  id="order-phone"
                  className="checkout__input"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+237 6XX XX XX XX"
                  autoComplete="tel"
                  required
                />
                <label className="checkout__label" htmlFor="order-city">
                  Ville
                </label>
                <select
                  id="order-city"
                  className="checkout__input"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                >
                  {CAMEROON_CITIES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <label className="checkout__label" htmlFor="order-neighborhood">
                  Quartier
                </label>
                <input
                  id="order-neighborhood"
                  className="checkout__input"
                  value={neighborhood}
                  onChange={(event) => setNeighborhood(event.target.value)}
                  required
                />
                {error ? (
                  <p className="checkout__error" role="alert">
                    {error}
                  </p>
                ) : null}
              </div>
              <aside className="checkout__summary">
                <h2 className="checkout__summary-title">Récapitulatif</h2>
                <ul className="checkout__items">
                  {items.map((item) => (
                    <li
                      key={`${item.productId}-${item.variantId ?? item.size}-${item.color ?? ''}`}
                    >
                      <span>
                        {item.product.name}
                        {item.color ? ` · ${tv(item.color)}` : ''} · {item.size} × {item.quantity}
                      </span>
                      <span>{formatCfa(item.product.priceCfa * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="totals">
                  <div>
                    <dt>Sous-total indicatif</dt>
                    <dd>{formatCfa(subtotal)}</dd>
                  </div>
                  <div>
                    <dt>Livraison</dt>
                    <dd>À confirmer</dd>
                  </div>
                </dl>
                <button
                  className="checkout__pay checkout__whatsapp"
                  type="submit"
                  disabled={pending}
                >
                  {pending ? (
                    'Enregistrement…'
                  ) : (
                    <>
                      {t('product.commander')} <WhatsAppMark />
                    </>
                  )}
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
