'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

type Stock = {
  id: string;
  quantityOnHand: number;
  quantityReserved: number;
  variant: { sku: string; name: string };
  warehouse: { code: string; name: string };
};

type Warehouse = { id: string; code: string; name: string; city: string };

export default function AdminStock() {
  const { isReady } = useAuth();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [variants, setVariants] = useState<Array<{ id: string; sku: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [wh, setWh] = useState({ code: '', name: '', city: '' });
  const [adj, setAdj] = useState({ variantId: '', warehouseId: '', quantity: '', reason: '' });

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    setLoading(true);
    try {
      const [s, p, w] = await Promise.all([
        fetch(`${API}/admin/inventory`, { headers: { authorization: `Bearer ${token}` } }),
        fetch(`${API}/products`, { headers: { authorization: `Bearer ${token}` } }),
        fetch(`${API}/admin/warehouses`, { headers: { authorization: `Bearer ${token}` } }),
      ]);
      if (s.ok) setStocks((await s.json()) as Stock[]);
      if (w.ok) setWarehouses((await w.json()) as Warehouse[]);
      // products for variant ids
      if (p.ok) {
        const prods = (await p.json()) as Array<{
          variants: Array<{ id: string; sku: string; name: string }>;
        }>;
        setVariants(
          prods.flatMap((prod) =>
            prod.variants.map((v) => ({ id: v.id, sku: v.sku, name: v.name })),
          ),
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isReady) return;
    void load();
  }, [isReady, load]);

  async function createWarehouse(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setError('');
    const res = await fetch(`${API}/admin/warehouses`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(wh),
    });
    if (!res.ok) {
      let m = 'Création impossible.';
      try {
        const b = await res.json();
        m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m;
      } catch {
        // Ignore a non-JSON error response.
      }
      setError(m);
      return;
    }
    const created = (await res.json()) as Warehouse;
    setWarehouses((prev) => [...prev, created]);
    setWh({ code: '', name: '', city: '' });
  }

  async function adjust(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setError('');
    const res = await fetch(`${API}/admin/inventory/adjust`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        variantId: adj.variantId,
        warehouseId: adj.warehouseId,
        quantity: Number(adj.quantity),
        reason: adj.reason,
      }),
    });
    if (!res.ok) {
      let m = 'Ajustement impossible.';
      try {
        const b = await res.json();
        m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m;
      } catch {
        // Ignore a non-JSON error response.
      }
      setError(m);
      return;
    }
    setAdj({ variantId: '', warehouseId: '', quantity: '', reason: '' });
    await load();
  }

  return (
    <div className="admin-page">
      <h1 className="admin__title">Stock et entrepôts</h1>
      {error ? (
        <p className="checkout__error" role="alert">
          {error}
        </p>
      ) : null}

      <section style={{ marginBottom: 24 }}>
        <h2>Créer un entrepôt</h2>
        <form onSubmit={createWarehouse} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            placeholder="Code"
            value={wh.code}
            onChange={(e) => setWh({ ...wh, code: e.target.value })}
            required
          />
          <input
            placeholder="Nom"
            value={wh.name}
            onChange={(e) => setWh({ ...wh, name: e.target.value })}
            required
          />
          <input
            placeholder="Ville"
            value={wh.city}
            onChange={(e) => setWh({ ...wh, city: e.target.value })}
            required
          />
          <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm">
            Créer
          </button>
        </form>
        {warehouses.length ? (
          <ul style={{ marginTop: 8 }}>
            {warehouses.map((w) => (
              <li key={w.id}>
                {w.code} — {w.name} ({w.city}) <code style={{ fontSize: 11 }}>{w.id}</code>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Réception de stock</h2>
        <form onSubmit={adjust} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            value={adj.variantId}
            onChange={(e) => setAdj({ ...adj, variantId: e.target.value })}
            required
          >
            <option value="">Variante</option>
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.sku} — {v.name}
              </option>
            ))}
          </select>
          <select
            value={adj.warehouseId}
            onChange={(e) => setAdj({ ...adj, warehouseId: e.target.value })}
            required
          >
            <option value="">Entrepôt</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            placeholder="Quantité"
            value={adj.quantity}
            onChange={(e) => setAdj({ ...adj, quantity: e.target.value })}
            required
          />
          <input
            placeholder="Motif"
            value={adj.reason}
            onChange={(e) => setAdj({ ...adj, reason: e.target.value })}
            required
          />
          <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm">
            Enregistrer
          </button>
        </form>
        <p style={{ fontSize: 12, color: '#666' }}>
          Astuce : l'ID de l'entrepôt créé apparaît dans la liste ci-dessus.
        </p>
      </section>

      <section>
        <h2>Stock actuel</h2>
        {loading ? (
          <p>Chargement…</p>
        ) : (
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>Variante</th>
                <th>Entrepôt</th>
                <th>En stock</th>
                <th>Réservé</th>
                <th>Disponible</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map((s) => (
                <tr key={s.id}>
                  <td>
                    {s.variant.sku} — {s.variant.name}
                  </td>
                  <td>
                    {s.warehouse.code} ({s.warehouse.name})
                  </td>
                  <td>{s.quantityOnHand}</td>
                  <td>{s.quantityReserved}</td>
                  <td>{s.quantityOnHand - s.quantityReserved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
