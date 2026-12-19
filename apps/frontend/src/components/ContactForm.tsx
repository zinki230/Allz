'use client';

import { useState } from 'react';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { useLocale } from '@/components/LocaleProvider';
import type { MessageKey } from '@/lib/i18n';
import { useSiteContent } from '@/lib/site-content';

/**
 * Formulaire de contact. Démonstration front : la validation est locale et
 * l'envoi n'est pas encore branché. À remplacer par `POST /api/contact`
 * (ou `/api/support/tickets`) quand le backend l'expose — voir
 * docs/frontend/backoffice.md.
 */
export default function ContactForm() {
  const { t, locale } = useLocale();
  const { support } = useSiteContent();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();

    if (name.length < 2) {
      setError('contact.errorName');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError('contact.errorEmail');
      return;
    }
    if (message.length < 10) {
      setError('contact.errorMessage');
      return;
    }
    setError(null);
    setSent(true);
  }

  return (
    <div className="info-page">
      <Header variant="shop" />
      <main className="wrap info">
        <h1 className="info__title">{t('contact.title')}</h1>
        <p className="info__intro">{t('contact.intro')}</p>

        <div className="contact">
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
                <h2 className="contact__done-title">{t('contact.success')}</h2>
                <p className="contact__done-text">{t('contact.successText')}</p>
                <button className="contact__btn" type="button" onClick={() => setSent(false)}>
                  {t('contact.again')}
                </button>
              </div>
            ) : (
              <form className="contact__form" onSubmit={handleSubmit} noValidate>
                <label className="field">
                  <span className="field__label">{t('contact.name')}</span>
                  <input
                    className="field__input"
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder={t('contact.namePlaceholder')}
                    required
                  />
                </label>

                <label className="field">
                  <span className="field__label">{t('contact.email')}</span>
                  <input
                    className="field__input"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="vous@exemple.com"
                    required
                  />
                </label>

                <label className="field">
                  <span className="field__label">{t('contact.subject')}</span>
                  <select className="field__input" name="subject" defaultValue="order">
                    <option value="order">{t('contact.subjectOrder')}</option>
                    <option value="delivery">{t('contact.subjectDelivery')}</option>
                    <option value="return">{t('contact.subjectReturn')}</option>
                    <option value="other">{t('contact.subjectOther')}</option>
                  </select>
                </label>

                <label className="field">
                  <span className="field__label">{t('contact.message')}</span>
                  <textarea
                    className="field__input contact__textarea"
                    name="message"
                    rows={5}
                    placeholder={t('contact.messagePlaceholder')}
                    required
                  />
                </label>

                {error ? (
                  <p className="auth__error" role="alert">
                    {t(error)}
                  </p>
                ) : null}

                <button className="contact__btn" type="submit">
                  {t('contact.send')}
                </button>
              </form>
            )}
          </section>

          <aside className="contact__aside">
            <section className="info-card">
              <h2 className="info-card__title">{t('contact.hoursTitle')}</h2>
              <p className="info-card__text">{support.hours[locale]}</p>
            </section>
            <section className="info-card">
              <h2 className="info-card__title">{t('contact.channelsTitle')}</h2>
              <p className="info-card__text">{support.channels[locale]}</p>
              <p className="info-card__text">
                <a href={`mailto:${support.email}`}>{support.email}</a>
                {' — '}
                <a href={`tel:${support.phone.replace(/\s+/g, '')}`}>{support.phone}</a>
              </p>
            </section>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
