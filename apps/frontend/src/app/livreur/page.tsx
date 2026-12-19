'use client';

import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { isCourierUser } from '@/lib/session';
import { findStaffByEmail } from '@/lib/admin-store';
import {
  assignOrderToCourier,
  setOrderStatus,
  useAdminState,
  type OrderStatus,
} from '@/lib/admin-store';
import { formatCfa } from '@/lib/catalog';

const STATUS_LABELS: Record<OrderStatus, string> = {
  attente: 'Acheté',
  expedie: 'Expédié',
  livre: 'Livré',
  echec: 'Échec',
};

export default function CourierPage() {
  const { user } = useAuth();
  const { orders } = useAdminState();

  if (!isCourierUser(user)) {
    return (
      <main className="wrap" style={{ padding: '40px 0' }}>
        <h1>Accès réservé aux livreurs</h1>
        <p>Connectez-vous avec un compte livreur pour accéder à cet espace.</p>
        <Link href="/connexion?next=%2Flivreur">Se connecter</Link>
      </main>
    );
  }

  const email = user!.email;
  const staff = findStaffByEmail(email);
  const courierCity = staff?.city;
  const available = orders.filter((order) => {
    if (order.courier) return false;
    if (order.status === 'livre' || order.status === 'echec') return false;
    if (courierCity && order.city && order.city !== courierCity) return false;
    return true;
  });
  const mine = orders.filter((order) => order.courier === email);

  return (
    <main className="wrap" style={{ padding: '24px 0 40px' }}>
      <h1>Espace livreur</h1>
      <p>Commandes à prendre en charge et suivies par {user!.name}.</p>

      <section style={{ marginTop: 24 }}>
        <h2>Commandes disponibles</h2>
        {available.length === 0 ? (
          <p>Aucune commande disponible.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 12 }}>
            {available.map((order) => (
              <li
                key={order.id}
                style={{ border: '1px solid #ddd', borderRadius: 12, padding: 12 }}
              >
                <strong>{order.id}</strong> — {order.product} — {formatCfa(order.priceCfa)}
                <br />
                Client : {order.customer ?? '—'} {order.phone ? `· ${order.phone}` : ''}
                {order.city ? (
                  <>
                    <br />
                    Ville : {order.city}
                    {order.neighborhood ? ` - ${order.neighborhood}` : ''}
                  </>
                ) : null}
                <br />
                Statut : {STATUS_LABELS[order.status]}
                <br />
                <button
                  type="button"
                  onClick={() => assignOrderToCourier(order.id, email)}
                  style={{ marginTop: 8 }}
                >
                  Accepter la livraison
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Mes livraisons</h2>
        {mine.length === 0 ? (
          <p>Aucune livraison en cours.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 12 }}>
            {mine.map((order) => (
              <li
                key={order.id}
                style={{ border: '1px solid #ddd', borderRadius: 12, padding: 12 }}
              >
                <strong>{order.id}</strong> — {order.product} — {formatCfa(order.priceCfa)}
                <br />
                Client : {order.customer ?? '—'} {order.phone ? `· ${order.phone}` : ''}
                {order.city ? (
                  <>
                    <br />
                    Ville : {order.city}
                    {order.neighborhood ? ` - ${order.neighborhood}` : ''}
                  </>
                ) : null}
                <br />
                Statut : {STATUS_LABELS[order.status]}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button type="button" onClick={() => setOrderStatus(order.id, 'livre')}>
                    Marquer livré
                  </button>
                  <button type="button" onClick={() => setOrderStatus(order.id, 'echec')}>
                    Échec
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
