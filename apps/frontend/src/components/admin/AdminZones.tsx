'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

type Zone = { id: string; code: string; name: string; city: string; fee: number };

export default function AdminZones() {
  const { isReady } = useAuth();
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ code: '', name: '', city: '', fee: '' });

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    // no list endpoint; keep local. We'll just store created.
    setLoading(false);
  }, []);

  useEffect(() => { if (isReady) void load(); }, [isReady, load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setError('');
    const res = await fetch(`${API}/admin/delivery-zones`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ code: draft.code, name: draft.name, city: draft.city, fee: Number(draft.fee) }),
    });
    if (!res.ok) {
      let m = 'Création impossible.';
      try { const b = await res.json(); m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m; } catch {}
      setError(m);
      return;
    }
    const created = (await res.json()) as Zone;
    setZones((prev) => [...prev, created]);
    setDraft({ code: '', name: '', city: '', fee: '' });
  }

  return (
    <div className="admin-page">
      <h1 className="admin__title">Zones de livraison</h1>
      {error ? <p className="checkout__error" role="alert">{error}</p> : null}
      <form onSubmit={create} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <input placeholder="Code" value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} required />
        <input placeholder="Nom" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
        <input placeholder="Ville" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} required />
        <input type="number" min={0} placeholder="Frais (FCFA)" value={draft.fee} onChange={(e) => setDraft({ ...draft, fee: e.target.value })} required />
        <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm">Créer</button>
      </form>
      {zones.length ? (
        <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th>Code</th><th>Nom</th><th>Ville</th><th>Frais</th><th>ID</th></tr></thead>
          <tbody>
            {zones.map((z) => (
              <tr key={z.id}>
                <td>{z.code}</td><td>{z.name}</td><td>{z.city}</td><td>{z.fee}</td><td><code style={{ fontSize: 11 }}>{z.id}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p>Aucune zone créée dans cette session.</p>}
      <p style={{ fontSize: 12, color: '#666' }}>L'ID de la zone sert à créer une livraison.</p>
    </div>
  );
}
