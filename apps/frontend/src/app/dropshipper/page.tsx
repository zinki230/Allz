'use client';

import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { isDropshipperUser } from '@/lib/session';
import { useAdminState } from '@/lib/admin-store';
import { formatCfa } from '@/lib/catalog';

export default function DropshipperPage() {
  const { user } = useAuth();
  const { products } = useAdminState();

  if (!isDropshipperUser(user)) {
    return (
      <main className="wrap" style={{ padding: '40px 0' }}>
        <h1>Accès réservé aux dropshippeurs</h1>
        <p>Connectez-vous avec un compte affilié pour accéder à cet espace.</p>
        <Link href="/connexion?next=%2Fdropshipper">Se connecter</Link>
      </main>
    );
  }

  return (
    <main className="wrap" style={{ padding: '24px 0 40px' }}>
      <h1>Espace dropshippeur</h1>
      <p>Bienvenue {user!.name}. Partagez les liens produits et suivez vos ventes.</p>

      <section style={{ marginTop: 24 }}>
        <h2>Produits à partager</h2>
        <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 12 }}>
          {products.map((product) => (
            <li
              key={product.id}
              style={{ border: '1px solid #ddd', borderRadius: 12, padding: 12 }}
            >
              <strong>{product.name}</strong> — {formatCfa(product.priceCfa)}
              <br />
              <code>{`/produit/${product.id}?ref=${encodeURIComponent(user!.email)}`}</code>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
