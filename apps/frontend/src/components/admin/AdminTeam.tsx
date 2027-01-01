'use client';

import { useState } from 'react';
import StatusModal from '@/components/admin/StatusModal';
import { CAMEROON_CITIES } from '@/lib/cities';
import {
  STAFF_ROLES,
  STAFF_ROLE_LABELS,
  addStaffAccount,
  removeStaffAccount,
  useAdminState,
  type StaffRole,
} from '@/lib/admin-store';
import AdminTableScroll from '@/components/admin/AdminTableScroll';

/**
 * Comptes à privilèges (démonstration locale).
 * Le backend devra gérer les rôles ADMIN, LIVREUR, COMPTABLE, AFFILIE et
 * protéger ces actions — voir docs/frontend/backoffice.md.
 */
export default function AdminTeam() {
  const { staff } = useAdminState();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('livreur');
  const [city, setCity] = useState<string>('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; title: string } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Indiquez le nom du membre (2 caractères minimum).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Adresse e-mail invalide.');
      return;
    }
    const failure = addStaffAccount({
      name,
      email,
      role,
      ...(city ? { city } : {}),
    });
    if (failure) {
      setError(failure);
      return;
    }
    setError('');
    setName('');
    setEmail('');
    setRole('livreur');
    setCity('');
    setStatus({ ok: true, title: 'Compte créé avec succès' });
  }

  function handleDelete(id: string) {
    const ok = removeStaffAccount(id);
    setStatus({
      ok,
      title: ok ? 'Compte supprimé' : 'Impossible de supprimer le compte administrateur principal',
    });
  }

  return (
    <>
      <h1 className="admin__title">Comptes à privilèges</h1>
      <p className="admin__sub">
        Créez ou supprimez les comptes de l&apos;équipe : admin, livreur, comptable, affilié
        (dropshippeur)
      </p>
      <p className="admin-content__hint">
        Mot de passe initial pour les nouveaux comptes : allz2026 (à changer à la première
        connexion).
      </p>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Nouveau compte</h2>
        </header>
        <form className="admin-team-form" onSubmit={handleSubmit} noValidate>
          <label className="admin-field">
            <span>Nom</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nom du membre"
            />
          </label>
          <label className="admin-field">
            <span>E-mail</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="membre@allz.cm"
            />
          </label>
          <label className="admin-field">
            <span>Privilège</span>
            <select
              className="admin-select"
              value={role}
              onChange={(event) => setRole(event.target.value as StaffRole)}
            >
              {STAFF_ROLES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="admin-field">
            <span>Ville (livreur)</span>
            <select
              className="admin-select"
              value={city}
              onChange={(event) => setCity(event.target.value)}
            >
              <option value="">Toutes les villes</option>
              {CAMEROON_CITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <button className="admin-btn admin-btn--solid" type="submit">
            Créer le compte
          </button>
        </form>
        {error ? (
          <p className="auth__error" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Comptes existants</h2>
        </header>
        <AdminTableScroll>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>E-mail</th>
                <th>Privilège</th>
                <th>Ville</th>
                <th>Créé le</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => {
                const primary = member.email === 'admin@allz.cm';
                return (
                  <tr key={member.id}>
                    <td>
                      <strong>{member.name}</strong>
                    </td>
                    <td>
                      <strong>{member.email}</strong>
                    </td>
                    <td>
                      <span className={`admin-role is-${member.role}`}>
                        {STAFF_ROLE_LABELS[member.role]}
                      </span>
                    </td>
                    <td>{member.city ?? '—'}</td>
                    <td>{member.createdAt}</td>
                    <td>
                      {primary ? (
                        <span className="admin-role-primary">Compte principal</span>
                      ) : (
                        <button
                          className="admin-suspend"
                          type="button"
                          onClick={() => handleDelete(member.id)}
                        >
                          Supprimer
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </AdminTableScroll>
      </section>

      {status ? (
        <StatusModal ok={status.ok} title={status.title} onClose={() => setStatus(null)} />
      ) : null}
    </>
  );
}
