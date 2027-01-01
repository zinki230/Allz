'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { formatCfa } from '@/lib/catalog';
import { getAccessToken } from '@/lib/session';
import AdminTableScroll from '@/components/admin/AdminTableScroll';

type Order = {
  id: string;
  orderNumber: string;
  channel: string;
  status: string;
  total: string | number;
  actualSaleAmount: string | number | null;
  createdAt: string;
  guestName: string | null;
  guestPhone: string | null;
  customer: { fullName: string; phone: string | null } | null;
  items: Array<{ productName: string; quantity: number }>;
};
const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function AdminOverview() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    const response = await fetch(`${API}/orders/admin`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Chargement des commandes WhatsApp refusé.');
    setOrders(
      ((await response.json()) as Order[]).filter((order) => order.channel === 'WEB_WHATSAPP'),
    );
  }, []);
  useEffect(() => {
    setLoading(true);
    void load()
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Erreur API'))
      .finally(() => setLoading(false));
  }, [user?.id, load]);

  const pending = orders.filter(
    (order) => !['DELIVERED', 'CANCELED', 'FAILED', 'RETURNED'].includes(order.status),
  ).length;
  const delivered = orders.filter((order) => order.status === 'DELIVERED').length;
  const firstName = user?.name.split(' ')[0] ?? 'Admin';

  return (
    <>
      <h1 className="admin__title">Bon retour {firstName} !</h1>
      <p className="admin__sub">Suivi des commandes reçues via WhatsApp.</p>
      {error ? (
        <p className="auth__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="admin-stats">
        <article className="admin-stat admin-stat--orange">
          <div className="admin-stat__head">
            <span>Commandes WhatsApp</span>
          </div>
          <p className="admin-stat__value">{loading ? '…' : orders.length}</p>
        </article>
        <article className="admin-stat">
          <div className="admin-stat__head">
            <span>À traiter / livrer</span>
          </div>
          <p className="admin-stat__value">{loading ? '…' : pending}</p>
        </article>
        <article className="admin-stat">
          <div className="admin-stat__head">
            <span>Livrées</span>
          </div>
          <p className="admin-stat__value">{loading ? '…' : delivered}</p>
        </article>
      </div>
      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Dernières commandes WhatsApp</h2>
          <Link className="admin-btn admin-btn--solid admin-btn--sm" href="/admin/commandes">
            Toutes les commandes
          </Link>
        </header>
        {loading ? (
          <p className="admin-empty">Chargement…</p>
        ) : orders.length === 0 ? (
          <p className="admin-empty">Aucune commande WhatsApp enregistrée.</p>
        ) : (
          <AdminTableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Client</th>
                  <th>Articles</th>
                  <th>Date</th>
                  <th>État</th>
                  <th>Vendu</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 8).map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.orderNumber}</strong>
                    </td>
                    <td>
                      {order.customer?.fullName ?? order.guestName ?? '—'}
                      <br />
                      {order.customer?.phone ?? order.guestPhone ?? ''}
                    </td>
                    <td>
                      {order.items
                        .map((item) => `${item.productName} ×${item.quantity}`)
                        .join(', ')}
                    </td>
                    <td>{new Date(order.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td>{order.status}</td>
                    <td>
                      {order.actualSaleAmount === null
                        ? 'À valider'
                        : formatCfa(Number(order.actualSaleAmount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </section>
    </>
  );
}
