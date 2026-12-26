'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { formatCfa } from '@/lib/catalog';
import { getAccessToken } from '@/lib/session';

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  total: string | number;
  createdAt: string;
  guestName: string | null;
  guestPhone: string | null;
  customer: { fullName: string; email: string } | null;
  items: Array<{ productName: string; variantName: string; quantity: number }>;
};
const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
const STATUS = [
  'AWAITING_REVIEW',
  'AWAITING_PAYMENT',
  'CONFIRMED',
  'PROCESSING',
  'READY_FOR_DELIVERY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELED',
  'FAILED',
  'RETURNED',
];

export default function AdminOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    const response = await fetch(`${API}/orders/admin`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok)
      throw new Error(
        'Chargement des commandes refusé par l’API. Vérifiez le rôle et la connexion.',
      );
    setOrders((await response.json()) as Order[]);
  }, []);
  useEffect(() => {
    setLoading(true);
    void load()
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Erreur API'))
      .finally(() => setLoading(false));
  }, [user?.id, load]);

  async function confirm(order: Order) {
    const token = getAccessToken();
    if (!API || !token) return;
    setBusyId(order.id);
    setError('');
    try {
      const response = await fetch(`${API}/orders/${order.id}/confirm-web`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) throw new Error('La confirmation a échoué.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur API');
    } finally {
      setBusyId('');
    }
  }

  const visible = status === 'all' ? orders : orders.filter((order) => order.status === status);
  return (
    <>
      <h1 className="admin__title">Commandes</h1>
      <p className="admin__sub">Données chargées depuis l’API.</p>
      <label className="admin-field">
        <span>État</span>
        <select
          className="admin-select"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">Tous les états</option>
          {STATUS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      {error ? (
        <p className="auth__error" role="alert">
          {error}
        </p>
      ) : null}
      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Commandes récentes</h2>
          <button
            type="button"
            className="admin-btn admin-btn--ghost admin-btn--sm"
            onClick={() => void load().catch(() => setError('Actualisation impossible.'))}
          >
            Actualiser
          </button>
        </header>
        {loading ? (
          <p className="admin-empty">Chargement…</p>
        ) : visible.length === 0 ? (
          <p className="admin-empty">Aucune commande dans l’API.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Client</th>
                  <th>Articles</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>État / action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.orderNumber}</strong>
                    </td>
                    <td>
                      {order.customer?.fullName ?? order.guestName ?? '—'}
                      <br />
                      {order.customer?.email ?? order.guestPhone ?? ''}
                    </td>
                    <td>
                      {order.items
                        .map(
                          (item) => `${item.productName} / ${item.variantName} ×${item.quantity}`,
                        )
                        .join(', ')}
                    </td>
                    <td>{new Date(order.createdAt).toLocaleString('fr-FR')}</td>
                    <td>{formatCfa(Number(order.total))}</td>
                    <td>
                      {order.status}
                      {order.status === 'AWAITING_REVIEW' ? (
                        <p>
                          <button
                            className="admin-btn admin-btn--solid admin-btn--sm"
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => void confirm(order)}
                          >
                            {busyId === order.id ? 'Confirmation…' : 'Confirmer'}
                          </button>
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
