'use client';

import Link from 'next/link';
import { useState } from 'react';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { useLocale } from '@/components/LocaleProvider';

/**
 * Mot de passe oublié. Démonstration front : aucune e-mail n'est envoyé.
 * Le backend expose `POST /api/auth/forgot-password` (réponse 202, même
 * message pour un e-mail inconnu) — voir docs/frontend/backoffice.md.
 */
const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function ForgotPasswordForm() {
  const { t } = useLocale();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError(t('auth.errorInvalidEmail'));
      return;
    }
    if (!API) {
      setError('Service indisponible. Réessayez plus tard.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const response = await fetch(`${API}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) {
        let message = 'Aucun compte n’est associé à cette adresse e-mail.';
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
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Envoi impossible. Réessayez.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="info-page">
      <Header variant="shop" />
      <main className="wrap info">
        <div className="forgot">
          <h1 className="forgot__title">{t('forgot.title')}</h1>
          <p className="info__intro">{t('forgot.intro')}</p>

          <section className="contact__card">
            {sent ? (
              <div className="contact__done" role="status">
                <span className="contact__done-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <h2 className="contact__done-title">{t('forgot.success')}</h2>
                <p className="contact__done-text">{t('forgot.successText')}</p>
              </div>
            ) : (
              <form className="contact__form" onSubmit={handleSubmit} noValidate>
                <label className="field">
                  <span className="field__label">{t('auth.email')}</span>
                  <input
                    className="field__input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="vous@exemple.com"
                    required
                  />
                </label>

                {error ? (
                  <p className="auth__error" role="alert">
                    {error}
                  </p>
                ) : null}

                <button className="contact__btn" type="submit" disabled={pending}>
                  {pending ? 'Envoi…' : t('forgot.send')}
                </button>
              </form>
            )}

            <p className="forgot__back">
              <Link href="/connexion">{t('forgot.back')}</Link>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
