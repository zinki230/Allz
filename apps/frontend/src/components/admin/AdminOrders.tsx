'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { formatCfa } from '@/lib/catalog';
import { getAccessToken } from '@/lib/session';

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  channel: string;
  total: string | number;
  actualSaleAmount: string | number | null;
  createdAt: string;
  guestName: string | null;
  guestPhone: string | null;
  customer: { fullName: string; email: string; phone?: string | null } | null;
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
function invoiceLink(order: Order): string | null {
  const rawPhone = (order.guestPhone ?? order.customer?.phone ?? '').replace(/\D/g, '');
  const phone = rawPhone.length === 9 ? `237${rawPhone}` : rawPhone;
  if (order.status !== 'DELIVERED' || !phone || order.actualSaleAmount === null) return null;
  const lines = order.items
    .map((item) => `${item.quantity} × ${item.productName} (${item.variantName})`)
    .join('\n');
  const message = `FACTURE ALLZ — ${order.orderNumber}\nCommande livrée.\n${lines}\nMontant final : ${Number(order.actualSaleAmount).toFixed(0)} XAF.\nMerci pour votre achat !`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export default function AdminOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [saleAmounts, setSaleAmounts] = useState<Record<string, string>>({});
  const [invoiceLinks, setInvoiceLinks] = useState<Record<string, string>>({});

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
    setOrders(
      ((await response.json()) as Order[]).filter((order) => order.channel === 'WEB_WHATSAPP'),
    );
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

  async function markDelivered(order: Order) {
    const token = getAccessToken();
    const actualSaleAmount = Number(saleAmounts[order.id]);
    if (!API || !token || !Number.isInteger(actualSaleAmount) || actualSaleAmount < 0) {
      setError('Saisissez le montant final réellement encaissé en XAF.');
      return;
    }
    setBusyId(order.id);
    setError('');
    try {
      const response = await fetch(`${API}/orders/admin/${order.id}/whatsapp-delivered`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ actualSaleAmount }),
      });
      if (!response.ok) throw new Error('Impossible de valider la livraison.');
      const result = (await response.json()) as { invoiceWhatsAppUrl: string | null };
      if (result.invoiceWhatsAppUrl)
        setInvoiceLinks((links) => ({ ...links, [order.id]: result.invoiceWhatsAppUrl! }));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erreur API');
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
                  <th>Montant indicatif</th>
                  <th>Vendu</th>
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
                      {order.actualSaleAmount === null
                        ? '—'
                        : formatCfa(Number(order.actualSaleAmount))}
                    </td>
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
                      {order.status !== 'DELIVERED' && order.status !== 'CANCELED' ? (
                        <div className="admin-stock-edit">
                          <input
                            aria-label={`Montant final pour ${order.orderNumber}`}
                            type="number"
                            min="0"
                            step="1"
                            value={saleAmounts[order.id] ?? ''}
                            onChange={(event) =>
                              setSaleAmounts((values) => ({
                                ...values,
                                [order.id]: event.target.value,
                              }))
                            }
                            placeholder="Montant XAF"
                          />
                          <button
                            className="admin-btn admin-btn--solid admin-btn--sm"
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => void markDelivered(order)}
                          >
                            {busyId === order.id ? 'Enregistrement…' : 'Livrée'}
                          </button>
                        </div>
                      ) : null}
                      {(invoiceLinks[order.id] ?? invoiceLink(order)) ? (
                        <p>
                          <a
                            className="admin-btn admin-btn--ghost admin-btn--sm"
                            href={invoiceLinks[order.id] ?? invoiceLink(order) ?? undefined}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Envoyer la facture WhatsApp
                          </a>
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
