'use client';

import { useState } from 'react';
import {
  addAnnouncement,
  removeAnnouncement,
  toggleAnnouncement,
  useAnnouncements,
  type AnnouncementTone,
} from '@/lib/announcements';
import AdminTableScroll from '@/components/admin/AdminTableScroll';

export default function AdminAnnouncements() {
  const list = useAnnouncements();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [tone, setTone] = useState<AnnouncementTone>('promo');
  const [error, setError] = useState('');

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const failure = addAnnouncement({ title, message, link, tone });
    if (failure) {
      setError(failure);
      return;
    }
    setError('');
    setTitle('');
    setMessage('');
    setLink('');
    setTone('promo');
  }

  return (
    <>
      <h1 className="admin__title">Annonces et promotions</h1>
      <p className="admin__sub">
        Messages affichés en haut du site public (accueil, boutique et pages d&apos;information)
      </p>

      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Publier une annonce</h2>
        </header>
        <form
          className="admin-team-form admin-team-form--announce"
          onSubmit={handleSubmit}
          noValidate
        >
          <label className="admin-field">
            <span>Titre</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Promo de fin d'année"
            />
          </label>
          <label className="admin-field">
            <span>Message</span>
            <input
              type="text"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="-15% avec le code ALLZ15"
            />
          </label>
          <label className="admin-field">
            <span>Lien (optionnel)</span>
            <input
              type="text"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="/boutique"
            />
          </label>
          <label className="admin-field">
            <span>Type</span>
            <select
              className="admin-select"
              value={tone}
              onChange={(event) => setTone(event.target.value as AnnouncementTone)}
            >
              <option value="promo">Promotion</option>
              <option value="info">Information</option>
            </select>
          </label>
          <button className="admin-btn admin-btn--solid" type="submit">
            Publier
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
          <h2>Annonces existantes</h2>
        </header>
        {list.length === 0 ? (
          <p className="admin-empty">Aucune annonce pour le moment.</p>
        ) : (
          <AdminTableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Message</th>
                  <th>Lien</th>
                  <th>Type</th>
                  <th>État</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {list.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                    </td>
                    <td>{item.message}</td>
                    <td>{item.link || '—'}</td>
                    <td>
                      <span className={`admin-role${item.tone === 'promo' ? ' is-admin' : ''}`}>
                        {item.tone === 'promo' ? 'Promotion' : 'Information'}
                      </span>
                    </td>
                    <td>
                      <button
                        className={`admin-suspend${item.active ? '' : ' is-restore'}`}
                        type="button"
                        onClick={() => toggleAnnouncement(item.id)}
                      >
                        {item.active ? 'Publiée — masquer' : 'Masquée — publier'}
                      </button>
                    </td>
                    <td>
                      <button
                        className="admin-suspend"
                        type="button"
                        onClick={() => removeAnnouncement(item.id)}
                      >
                        Supprimer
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
