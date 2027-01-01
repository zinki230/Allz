'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { getAccessToken } from '@/lib/session';
import AdminTableScroll from '@/components/admin/AdminTableScroll';

type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  roles: Array<{ role: { code: string; name: string } }>;
};
const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function AdminUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    const response = await fetch(`${API}/admin/users`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Accès utilisateurs refusé. Vérifiez votre rôle ADMIN.');
    setUsers((await response.json()) as AdminUser[]);
  }, []);
  useEffect(() => {
    setLoading(true);
    void load()
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Erreur API'))
      .finally(() => setLoading(false));
  }, [user?.id, load]);
  async function toggle(item: AdminUser) {
    const token = getAccessToken();
    if (!API || !token) return;
    const next = item.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setBusyId(item.id);
    setError('');
    try {
      const response = await fetch(`${API}/admin/users/${item.id}/status`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      if (!response.ok) throw new Error('Changement de statut refusé.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur API');
    } finally {
      setBusyId('');
    }
  }
  return (
    <>
      <h1 className="admin__title">Utilisateurs</h1>
      <p className="admin__sub">Liste et état des comptes issus de l’API.</p>
      {error ? (
        <p className="auth__error" role="alert">
          {error}
        </p>
      ) : null}
      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Comptes</h2>
          <button
            className="admin-btn admin-btn--ghost admin-btn--sm"
            type="button"
            onClick={() => void load().catch(() => setError('Actualisation impossible.'))}
          >
            Actualiser
          </button>
        </header>
        {loading ? (
          <p className="admin-empty">Chargement…</p>
        ) : users.length === 0 ? (
          <p className="admin-empty">Aucun compte dans l’API.</p>
        ) : (
          <AdminTableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>E-mail</th>
                  <th>Rôles</th>
                  <th>État</th>
                  <th>Créé</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => (
                  <tr key={item.id}>
                    <td>{item.fullName}</td>
                    <td>{item.email}</td>
                    <td>{item.roles.map(({ role }) => role.name).join(', ') || 'Client'}</td>
                    <td>{item.status}</td>
                    <td>{new Date(item.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td>
                      <button
                        className="admin-btn admin-btn--ghost admin-btn--sm"
                        type="button"
                        disabled={busyId === item.id || item.id === user?.id}
                        onClick={() => void toggle(item)}
                      >
                        {item.status === 'ACTIVE' ? 'Suspendre' : 'Réactiver'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminTableScroll>
        )}
      </section>
    </>
  );
}
