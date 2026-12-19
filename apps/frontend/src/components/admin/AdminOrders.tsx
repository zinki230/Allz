'use client';

import { useState } from 'react';
import { formatCfa } from '@/lib/catalog';
import { setOrderStatus, useAdminState, type OrderStatus } from '@/lib/admin-store';

const TABS: Array<{ key: 'all' | OrderStatus; label: string }> = [
  { key: 'all', label: 'Toutes' },
  { key: 'attente', label: 'En attente' },
  { key: 'expedie', label: 'Expédiées' },
  { key: 'livre', label: 'Livrés' },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  attente: 'Acheté',
  expedie: 'Expédié',
  livre: 'Livré',
  echec: 'Échec',
};

export default function AdminOrders() {
  const { orders } = useAdminState();
  const [tab, setTab] = useState<'all' | OrderStatus>('all');
  // Optimiste : le statut change à l'écran avant l'enregistrement.
  const [overrides, setOverrides] = useState<Record<string, OrderStatus>>({});

  const displayed = orders.map((order) => ({
    ...order,
    status: overrides[order.id] ?? order.status,
  }));
  const visible = tab === 'all' ? displayed : displayed.filter((order) => order.status === tab);

  function handleStatus(id: string, next: OrderStatus, previous: OrderStatus) {
    setOverrides((prev) => ({ ...prev, [id]: next }));
    try {
      setOrderStatus(id, next);
    } catch {
      setOverrides((prev) => ({ ...prev, [id]: previous }));
    }
  }

  return (
    <>
      <h1 className="admin__title">Les différentes commandes</h1>
      <p className="admin__sub">Voici la liste des différentes commandes</p>

      <div
        className="admin-tabs admin-tabs--filters"
        role="tablist"
        aria-label="Filtrer les commandes"
      >
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`admin-tab${tab === item.key ? ' is-active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Commandes</h2>
        </header>
        {visible.length === 0 ? (
          <p className="admin-empty">Aucune commande pour ce filtre.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>N° de commande</th>
                  <th>Client / Téléphone</th>
                  <th>Produit</th>
                  <th>Date d&apos;achat</th>
                  <th>Prix d&apos;achat</th>
                  <th>Paiement</th>
                  <th>Livreur</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.id}</strong>
                    </td>
                    <td>
                      {order.customer ?? '—'}
                      {order.phone ? (
                        <>
                          <br />
                          {order.phone}
                        </>
                      ) : null}
                      {order.city ? (
                        <>
                          <br />
                          {order.city}
                          {order.neighborhood ? ` - ${order.neighborhood}` : ''}
                        </>
                      ) : null}
                    </td>
                    <td>
                      <strong>{order.product}</strong>
                    </td>
                    <td>{order.date}</td>
                    <td>{formatCfa(order.priceCfa)}</td>
                    <td>{order.payment}</td>
                    <td>{order.courier ?? '—'}</td>
                    <td>
                      <select
                        className={`admin-status-select is-${order.status}`}
                        aria-label={`Statut de la commande ${order.id}`}
                        value={order.status}
                        onChange={(event) =>
                          handleStatus(order.id, event.target.value as OrderStatus, order.status)
                        }
                      >
                        {Object.entries(STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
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
