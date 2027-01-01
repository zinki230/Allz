'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { useLocale } from '@/components/LocaleProvider';
import { formatCfa } from '@/lib/catalog';
import { getAccessToken } from '@/lib/session';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

type OrderItem = { productName: string; variantName: string; quantity: number; lineTotal?: string | number };
type Order = {
  id: string;
  orderNumber: string;
  status: string;
  channel: string;
  total: string | number;
  createdAt: string;
  items: OrderItem[];
};

const STATUS_LABEL: Record<string, string> = {
  AWAITING_REVIEW: 'En attente de confirmation',
  AWAITING_PAYMENT: 'En attente de paiement',
  CONFIRMED: 'Confirmée',
  PROCESSING: 'En préparation',
  READY_FOR_DELIVERY: 'Prête pour la livraison',
  OUT_FOR_DELIVERY: 'En livraison',
  DELIVERED: 'Livrée',
  CANCELED: 'Annulée',
  FAILED: 'Échouée',
  RETURNED: 'Retournée',
};

const CANCELLABLE = new Set(['AWAITING_REVIEW', 'AWAITING_PAYMENT']);

export default function MyOrders() {
  const { user, isReady } = useAuth();
  const { t } = useLocale();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    const response = await fetch(`${API}/orders/mine`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Impossible de charger vos commandes.');
    setOrders((await response.json()) as Order[]);
  }, []);

  useEffect(() => {
    if (!isReady) return;
    setLoading(true);
    void load()
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Erreur'))
      .finally(() => setLoading(false));
  }, [isReady, user?.id, load]);

  async function clearHistory() {
    const token = getAccessToken();
    if (!API || !token) return;
    if (!window.confirm('Vider tout votre historique de commandes ? Vos commandes, leurs lignes et réservations seront supprimées.'))
      return;
    if (!window.confirm('Dernière confirmation : cette suppression est irréversible. Continuer ?'))
      return;
    setClearing(true);
    setError('');
    try {
      const response = await fetch(`${API}/orders/mine`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Impossible de vider l’historique.');
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setClearing(false);
    }
  }

  async function cancel(order: Order) {
    const token = getAccessToken();
    if (!API || !token) return;
    setBusyId(order.id);
    setError('');
    try {
      const response = await fetch(`${API}/orders/mine/${order.id}/cancel`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Annulation impossible.');
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="account-page">
      <Header variant="shop" />
      <main className="wrap account">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h1 className="account__title">Mes commandes</h1>
          {user && orders.length > 0 ? (
            <button
              type="button"
              className="admin-btn admin-btn--sm"
              disabled={clearing}
              onClick={() => void clearHistory()}
            >
              {clearing ? 'Suppression…' : 'Vider l’historique'}
            </button>
          ) : null}
        </div>
        {!isReady || loading ? (
          <p>Chargement…</p>
        ) : !user ? (
          <p>
            Connectez-vous pour voir vos commandes.{' '}
            <Link href="/connexion?next=%2Fcommandes">Se connecter</Link>
          </p>
        ) : error ? (
          <p className="checkout__error" role="alert">{error}</p>
        ) : orders.length === 0 ? (
          <div className="checkout__empty">
            <p>Vous n’avez pas encore de commande.</p>
            <Link className="btn btn--solid" href="/boutique">Voir la boutique</Link>
          </div>
        ) : (
          <ul className="account__orders" style={{ listStyle: 'none', padding: 0 }}>
            {orders.map((order) => (
              <li key={order.id} style={{ marginBottom: 16, padding: 16, background: '#fff', borderRadius: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <strong>{order.orderNumber}</strong>
                  <span>{STATUS_LABEL[order.status] ?? order.status}</span>
                </div>
                <p style={{ margin: '4px 0', fontSize: 13, color: '#666' }}>
                  {new Date(order.createdAt).toLocaleDateString('fr-FR')} à {new Date(order.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · {formatCfa(Number(order.total))}
                </p>
                <ul style={{ margin: '8px 0', paddingLeft: 18 }}>
                  {order.items.map((item, i) => (
                    <li key={i}>
                      {item.quantity} × {item.productName} ({item.variantName})
                    </li>
                  ))}
                </ul>
                {CANCELLABLE.has(order.status) ? (
                  <button
                    type="button"
                    className="btn"
                    disabled={busyId === order.id}
                    onClick={() => void cancel(order)}
                  >
                    {busyId === order.id ? 'Annulation…' : 'Annuler la commande'}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <p style={{ marginTop: 16 }}>
          <Link href="/compte">← Retour au compte</Link>
        </p>
      </main>
      <Footer />
    </div>
  );
}
