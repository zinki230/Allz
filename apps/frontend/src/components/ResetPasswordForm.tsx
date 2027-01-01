'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Footer from '@/components/Footer';
import Header from '@/components/Header';

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function ResetPasswordForm() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('token') ?? '';
    setToken(value);
    if (!value) setError('Lien de réinitialisation manquant ou invalide.');
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password.length < 10) {
      setError('Le nouveau mot de passe doit contenir au moins 10 caractères.');
      return;
    }
    if (password !== confirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    if (!API || !token) {
      setError('Lien de réinitialisation invalide.');
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`${API}/auth/reset-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      if (!response.ok) {
        let message = 'Lien de réinitialisation invalide ou expiré.';
        try {
          const body = (await response.json()) as { message?: string | string[] };
          message = Array.isArray(body.message)
            ? body.message.join(', ')
            : (body.message ?? message);
        } catch {
          // Réponse vide.
        }
        throw new Error(message);
      }
      setDone(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Réinitialisation impossible.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="info-page">
      <Header variant="shop" />
      <main className="wrap info">
        <div className="forgot">
          <h1 className="forgot__title">Nouveau mot de passe</h1>
          <p className="info__intro">Choisissez un nouveau mot de passe pour votre compte Allz.</p>
          <section className="contact__card">
            {done ? (
              <div className="contact__done" role="status">
                <h2 className="contact__done-title">Mot de passe modifié</h2>
                <p className="contact__done-text">
                  Votre mot de passe a été enregistré. Vous pouvez maintenant vous connecter.
                </p>
                <Link className="contact__btn" href="/connexion">
                  Se connecter
                </Link>
              </div>
            ) : (
              <form className="contact__form" onSubmit={(event) => void submit(event)} noValidate>
                <label className="field">
                  <span className="field__label">Nouveau mot de passe</span>
                  <input
                    className="field__input"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={10}
                    required
                  />
                </label>
                <label className="field">
                  <span className="field__label">Confirmer le mot de passe</span>
                  <input
                    className="field__input"
                    type="password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="new-password"
                    minLength={10}
                    required
                  />
                </label>
                {error ? (
                  <p className="auth__error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button className="contact__btn" type="submit" disabled={pending || !token}>
                  {pending ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
                </button>
              </form>
            )}
            <p className="forgot__back">
              <Link href="/connexion">Retour à la connexion</Link>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
