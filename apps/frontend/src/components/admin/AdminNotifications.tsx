'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAccessToken } from '@/lib/session';
import AdminTableScroll from '@/components/admin/AdminTableScroll';

type NotificationRow = {
  id: string;
  userId: string | null;
  channel: string;
  status: string;
  template: string;
  sentAt: string | null;
  failureCode: string | null;
  createdAt: string;
};
const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function AdminNotifications() {
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const token = getAccessToken();
    if (!API || !token) return;
    const response = await fetch(`${API}/admin/notifications`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Impossible de charger les notifications.');
    setRows((await response.json()) as NotificationRow[]);
  }, []);

  useEffect(() => {
    void load().catch((err: unknown) =>
      setError(err instanceof Error ? err.message : 'Erreur de chargement'),
    );
  }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const token = getAccessToken();
      if (!API || !token) throw new Error('Session API indisponible. Reconnectez-vous.');
      const response = await fetch(`${API}/admin/notifications`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          channel: 'EMAIL',
          template: 'admin-manual-email',
          payload: { to: to.trim(), subject: subject.trim(), text: text.trim() },
        }),
      });
      if (!response.ok)
        throw new Error(
          response.status === 503
            ? 'Redis doit être actif pour traiter les e-mails.'
            : 'L’e-mail n’a pas été mis en file. Vérifiez le rôle et la configuration.',
        );
      setMessage('E-mail ajouté à la file d’envoi. Son état apparaîtra dans le journal.');
      setTo('');
      setSubject('');
      setText('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur d’envoi');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="admin__title">Notifications et e-mails</h1>
      <p className="admin__sub">Envoi via la file Redis et suivi des tentatives.</p>
      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Nouvel e-mail</h2>
        </header>
        <form className="admin-team-form" onSubmit={submit}>
          <label className="admin-field">
            <span>Destinataire</span>
            <input
              type="email"
              required
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </label>
          <label className="admin-field">
            <span>Objet</span>
            <input
              required
              maxLength={200}
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          </label>
          <label className="admin-field">
            <span>Message texte</span>
            <textarea
              required
              rows={5}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <button className="admin-btn admin-btn--solid" type="submit" disabled={busy}>
            {busy ? 'Mise en file…' : 'Envoyer'}
          </button>
        </form>
        {message ? <p role="status">{message}</p> : null}
        {error ? (
          <p className="auth__error" role="alert">
            {error}
          </p>
        ) : null}
      </section>
      <section className="admin-card">
        <header className="admin-card__head">
          <h2>Journal des notifications</h2>
          <button
            className="admin-btn admin-btn--ghost admin-btn--sm"
            type="button"
            onClick={() => void load().catch(() => setError('Actualisation impossible.'))}
          >
            Actualiser
          </button>
        </header>
        {rows.length === 0 ? (
          <p className="admin-empty">Aucune notification enregistrée.</p>
        ) : (
          <AdminTableScroll>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Créée</th>
                  <th>Canal</th>
                  <th>Modèle</th>
                  <th>État</th>
                  <th>Détail</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{new Date(row.createdAt).toLocaleString('fr-FR')}</td>
                    <td>{row.channel}</td>
                    <td>{row.template}</td>
                    <td>{row.status}</td>
                    <td>
                      {row.failureCode ??
                        (row.sentAt
                          ? `Envoyée le ${new Date(row.sentAt).toLocaleString('fr-FR')}`
                          : '—')}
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
