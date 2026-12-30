'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

type User = { id: string; fullName: string | null; email: string };
type Commission = { id: string; status: string; amount: unknown; affiliate: { code: string }; order: { orderNumber: string; status: string } | null; createdAt: string };

export default function AdminAffiliates() {
  const { isReady } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [aff, setAff] = useState({ userId: '', code: '', commissionRate: '' });
  const [commUpd, setCommUpd] = useState({ id: '', status: 'APPROVED' });

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    const [u, c] = await Promise.all([
      fetch(`${API}/admin/users`, { headers: { authorization: `Bearer ${token}` } }),
      fetch(`${API}/admin/commissions`, { headers: { authorization: `Bearer ${token}` } }),
    ]);
    if (u.ok) setUsers((await u.json()) as User[]);
    if (c.ok) setCommissions((await c.json()) as Commission[]);
  }, []);

  useEffect(() => { if (isReady) void load(); }, [isReady, load]);

  async function createAffiliate(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setError(''); setMsg('');
    const res = await fetch(`${API}/admin/affiliates`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ userId: aff.userId, code: aff.code, commissionRate: Number(aff.commissionRate) }),
    });
    if (!res.ok) {
      let m = 'Création impossible.';
      try { const b = await res.json(); m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m; } catch {}
      setError(m);
      return;
    }
    setMsg('Affilié créé.');
    setAff({ userId: '', code: '', commissionRate: '' });
  }

  async function updateCommission(e: React.FormEvent) {
    e.preventDefault();
    const token = getAccessToken();
    if (!API || !token) return;
    setError(''); setMsg('');
    const res = await fetch(`${API}/admin/commissions/${commUpd.id}`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ status: commUpd.status }),
    });
    if (!res.ok) {
      let m = 'Mise à jour impossible.';
      try { const b = await res.json(); m = Array.isArray(b?.message) ? b.message.join(', ') : b?.message || m; } catch {}
      setError(m);
      return;
    }
    setMsg('Commission mise à jour.');
    await load();
  }

  return (
    <div className="admin-page">
      <h1 className="admin__title">Affiliés et commissions</h1>
      {error ? <p className="checkout__error" role="alert">{error}</p> : null}
      {msg ? <p style={{ color: 'green' }}>{msg}</p> : null}

      <section style={{ marginBottom: 24 }}>
        <h2>Créer un affilié</h2>
        <form onSubmit={createAffiliate} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select value={aff.userId} onChange={(e) => setAff({ ...aff, userId: e.target.value })} required>
            <option value="">Utilisateur</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.fullName ?? u.email}</option>)}
          </select>
          <input placeholder="Code" value={aff.code} onChange={(e) => setAff({ ...aff, code: e.target.value })} required />
          <input type="number" min={0} max={10000} placeholder="Taux (points de base, ex. 500 = 5%)" value={aff.commissionRate} onChange={(e) => setAff({ ...aff, commissionRate: e.target.value })} required />
          <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm">Créer</button>
        </form>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Mettre à jour une commission</h2>
        <form onSubmit={updateCommission} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input placeholder="ID commission" value={commUpd.id} onChange={(e) => setCommUpd({ ...commUpd, id: e.target.value })} required />
          <select value={commUpd.status} onChange={(e) => setCommUpd({ ...commUpd, status: e.target.value })}>
            {['APPROVED', 'PAID', 'CANCELED'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="submit" className="admin-btn admin-btn--solid admin-btn--sm">Mettre à jour</button>
        </form>
      </section>

      <section>
        <h2>Commissions</h2>
        {commissions.length ? (
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th>Affilié</th><th>Commande</th><th>Statut commande</th><th>Statut commission</th><th>Date</th></tr></thead>
            <tbody>
              {commissions.map((c) => (
                <tr key={c.id}>
                  <td>{c.affiliate.code}</td>
                  <td>{c.order?.orderNumber ?? '—'}</td>
                  <td>{c.order?.status ?? '—'}</td>
                  <td>{c.status}</td>
                  <td>{new Date(c.createdAt).toLocaleString('fr-FR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p>Aucune commission.</p>}
      </section>
    </div>
  );
}
