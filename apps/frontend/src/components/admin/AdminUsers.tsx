'use client';

import { useState } from 'react';
import { formatCfa } from '@/lib/catalog';
import { useDebouncedValue } from '@/lib/hooks';
import { toggleUserSuspended, useAdminState } from '@/lib/admin-store';

export default function AdminUsers() {
  const { users } = useAdminState();
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query, 250);
  const searching = query !== debounced;
  const q = debounced.trim().toLowerCase();
  // Optimiste : le bouton réagit avant l'enregistrement.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const visible = users.filter(
    (user) => !q || user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q),
  );

  function handleToggle(id: string, current: boolean) {
    const next = !current;
    setOverrides((prev) => ({ ...prev, [id]: next }));
    try {
      toggleUserSuspended(id);
    } catch {
      setOverrides((prev) => ({ ...prev, [id]: current }));
    }
  }

  return (
    <>
      <h1 className="admin__title">Vos différents utilisateurs</h1>
      <p className="admin__sub">Voici la liste des différents utilisateurs</p>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Utilisateurs</h2>
          <label className="admin__search admin__search--small">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx={11} cy={11} r={7} />
              <path d="M20 20l-3.2-3.2" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher"
              aria-label="Rechercher un utilisateur"
            />
          </label>
        </header>

        {searching ? (
          <div className="admin-table-wrap" aria-busy="true">
            <div className="admin-skeleton-rows" aria-hidden="true">
              {Array.from({ length: 4 }, (_, i) => (
                <div className="skeleton skeleton-line" key={i} />
              ))}
            </div>
          </div>
        ) : visible.length === 0 ? (
          <p className="admin-empty">Aucun utilisateur trouvé.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Nombre de commandes</th>
                  <th>Total dépensé</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((user) => {
                  const suspended = overrides[user.id] ?? user.suspended;
                  return (
                    <tr key={user.id} className={suspended ? 'is-suspended' : undefined}>
                      <td>
                        <strong>{user.name}</strong>
                      </td>
                      <td>
                        <strong>{user.email}</strong>
                      </td>
                      <td>{user.orders}</td>
                      <td>
                        <strong>{formatCfa(user.totalSpent)}</strong>
                      </td>
                      <td>
                        <button
                          className={`admin-suspend${suspended ? ' is-restore' : ''}`}
                          type="button"
                          onClick={() => handleToggle(user.id, suspended)}
                        >
                          {suspended ? 'Rétablir' : 'Suspendre'}
                        </button>
                      </td>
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
