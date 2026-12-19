'use client';

import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { isComptableUser } from '@/lib/session';
import { useAdminState } from '@/lib/admin-store';
import { formatCfa } from '@/lib/catalog';

export default function ComptablePage() {
  const { user } = useAuth();
  const { orders } = useAdminState();

  if (!isComptableUser(user)) {
    return (
      <main className="wrap" style={{ padding: '40px 0' }}>
        <h1>Accès réservé au comptable</h1>
        <p>Connectez-vous avec un compte comptable pour accéder à cet espace.</p>
        <Link href="/connexion?next=%2Fcomptable">Se connecter</Link>
      </main>
    );
  }

  const total = orders.reduce((sum, order) => sum + order.priceCfa, 0);
  const paid = orders
    .filter((order) => order.status === 'livre')
    .reduce((sum, order) => sum + order.priceCfa, 0);

  return (
    <main className="wrap" style={{ padding: '24px 0 40px' }}>
      <h1>Espace comptable</h1>
      <p>Bienvenue {user!.name}. Suivi des finances.</p>
      <p>Total commandes : {formatCfa(total)}</p>
      <p>Montant livré : {formatCfa(paid)}</p>
      <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 8, marginTop: 16 }}>
        {orders.map((order) => (
          <li key={order.id}>
            {order.id} — {order.product} — {formatCfa(order.priceCfa)} — {order.payment} —{' '}
            {order.status}
          </li>
        ))}
      </ul>
    </main>
  );
}
