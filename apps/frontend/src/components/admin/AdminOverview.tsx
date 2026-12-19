'use client';

import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { formatCfa } from '@/lib/catalog';
import { useAdminState } from '@/lib/admin-store';

const ORDER_LABELS: Record<string, string> = {
  attente: 'Acheté',
  expedie: 'Expédié',
  livre: 'Livré',
  echec: 'Échec',
};

export default function AdminOverview() {
  const { user } = useAuth();
  const { products, orders, users } = useAdminState();

  const firstName = (user?.name ?? 'Franck').split(' ')[0];
  const revenue = users.reduce((sum, u) => sum + u.totalSpent, 0);
  const top = [...products].sort((a, b) => b.reviews - a.reviews).slice(0, 3);
  const recent = orders.slice(0, 5);

  return (
    <>
      <h1 className="admin__title">Bon retour parmi nous {firstName} !</h1>
      <p className="admin__sub">Voici un aperçu du mois</p>

      <div className="admin-stats">
        <article className="admin-stat admin-stat--orange">
          <div className="admin-stat__head">
            <span>Valeur d&apos;achat total</span>
            <span className="admin-stat__icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 17l6-6 4 4 7-8" />
              </svg>
            </span>
          </div>
          <p className="admin-stat__value">{formatCfa(revenue)}</p>
          <p className="admin-stat__delta">
            <span>+11,8%</span> par rapport au mois dernier
          </p>
        </article>

        <article className="admin-stat">
          <div className="admin-stat__head">
            <span>Nombre de commandes</span>
            <span className="admin-stat__icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 12a8 8 0 1 1-2.3-5.6" />
                <path d="M20 4v5h-5" />
              </svg>
            </span>
          </div>
          <p className="admin-stat__value">{orders.length} chaussures</p>
          <p className="admin-stat__delta">
            <span className="is-down">-3,1%</span> par rapport au mois dernier
          </p>
        </article>

        <article className="admin-stat">
          <div className="admin-stat__head">
            <span>Nombre d&apos;utilisateurs</span>
            <span className="admin-stat__icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx={12} cy={8} r={4} />
                <path d="M4 20c1.6-3.4 4.6-5 8-5s6.4 1.6 8 5" />
              </svg>
            </span>
          </div>
          <p className="admin-stat__value">{users.length} utilisateurs</p>
          <p className="admin-stat__delta">
            <span>+11,8%</span> par rapport au mois dernier
          </p>
        </article>
      </div>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Meilleures ventes</h2>
          <Link className="admin-btn admin-btn--solid admin-btn--sm" href="/admin/produits">
            Tout voir
          </Link>
        </header>
        <ul className="admin-bestsellers">
          {top.map((product) => (
            <li key={product.id}>
              <img src={product.image} alt={product.name} width={64} height={64} />
              <div className="admin-bestsellers__info">
                <strong>{product.name}</strong>
                <span>{product.reviews} achats</span>
              </div>
              <div className={`admin-stock${product.quantity > 0 ? ' is-ok' : ' is-ko'}`}>
                <strong>{product.quantity > 0 ? 'Disponible' : 'Indisponible'}</strong>
                <span>{product.quantity} paires restantes</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Dernières commandes</h2>
          <Link className="admin-btn admin-btn--solid admin-btn--sm" href="/admin/commandes">
            Tout voir
          </Link>
        </header>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>N° de commande</th>
                <th>Produit</th>
                <th>Date d&apos;achat</th>
                <th>Prix d&apos;achat</th>
                <th>Paiement</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>{order.id}</strong>
                  </td>
                  <td>
                    <strong>{order.product}</strong>
                  </td>
                  <td>{order.date}</td>
                  <td>{formatCfa(order.priceCfa)}</td>
                  <td>{order.payment}</td>
                  <td>
                    <span className={`admin-status-tag is-${order.status}`}>
                      {ORDER_LABELS[order.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
