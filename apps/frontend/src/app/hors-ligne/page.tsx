'use client';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useLocale } from '@/components/LocaleProvider';

export default function HorsLignePage() {
  const { t } = useLocale();

  return (
    <div className="maintenance">
      <Header variant="shop" />
      <main className="maintenance__main">
        <section className="maintenance__card">
          <span className="maintenance__logo">
            <img src="/images/logo.png" alt="" width={44} height={44} />
            Allz
          </span>
          <p className="maintenance__eyebrow">PWA</p>
          <h1 className="maintenance__title">{t('offline.title')}</h1>
          <p className="maintenance__text">{t('offline.text')}</p>
          <div>
            <button
              className="btn btn--solid"
              type="button"
              onClick={() => window.location.reload()}
            >
              {t('offline.retry')}
              <svg
                className="btn__icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" />
              </svg>
            </button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
