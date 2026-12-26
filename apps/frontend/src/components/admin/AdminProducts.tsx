'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { formatCfa } from '@/lib/catalog';
import { getAccessToken } from '@/lib/session';

type Product = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: string;
  price: string | number;
  currency: string;
  isFeatured: boolean;
  images: Array<{ url: string; altText: string | null }>;
  categories: Array<{ category: { name: string } }>;
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    isActive: boolean;
    stocks: Array<{ quantityOnHand: number; quantityReserved: number }>;
  }>;
};

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function AdminProducts() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) {
      setError('Connectez-vous avec un compte autorisé pour charger le catalogue.');
      setLoading(false);
      return;
    }
    const response = await fetch(`${API}/admin/products`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Impossible de charger les produits depuis la base de données.');
    setProducts((await response.json()) as Product[]);
    setError('');
  }, []);

  useEffect(() => {
    setLoading(true);
    void load()
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Erreur API'))
      .finally(() => setLoading(false));
  }, [user?.id, load]);

  const visible = products.filter((product) => {
    const value = query.trim().toLowerCase();
    return !value || `${product.name} ${product.slug} ${product.variants.map((v) => v.sku).join(' ')}`.toLowerCase().includes(value);
  });

  return (
    <>
      <h1 className="admin__title">Produits</h1>
      <p className="admin__sub">Catalogue chargé depuis la base de données de la boutique.</p>
      {error ? <p className="auth__error" role="alert">{error}</p> : null}
      <section className="admin-card">
        <header className="admin-card__head">
          <h2>{products.length} produit{products.length === 1 ? '' : 's'}</h2>
          <button className="admin-btn admin-btn--ghost admin-btn--sm" type="button" onClick={() => void load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Actualisation impossible.'))}>
            Actualiser
          </button>
        </header>
        <label className="admin-field">
          <span>Rechercher</span>
          <input className="admin-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, référence ou SKU" />
        </label>
        {loading ? <p className="admin-empty">Chargement des produits…</p> : visible.length === 0 ? (
          <p className="admin-empty">{products.length ? 'Aucun résultat.' : 'Aucun produit enregistré dans la base de données.'}</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Produit</th><th>Catégories</th><th>Prix</th><th>Variantes</th><th>Stock disponible</th><th>État</th></tr></thead>
              <tbody>
                {visible.map((product) => {
                  const available = product.variants.reduce((sum, variant) => sum + variant.stocks.reduce((subtotal, stock) => subtotal + stock.quantityOnHand - stock.quantityReserved, 0), 0);
                  return (
                    <tr key={product.id}>
                      <td>{product.name}<br /><small>{product.slug}</small></td>
                      <td>{product.categories.map(({ category }) => category.name).join(', ') || '—'}</td>
                      <td>{formatCfa(Number(product.price))}</td>
                      <td>{product.variants.length} ({product.variants.filter((variant) => variant.isActive).length} actives)</td>
                      <td>{available}</td>
                      <td>{product.status === 'ACTIVE' ? 'Publié' : product.status === 'DRAFT' ? 'Brouillon' : product.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
