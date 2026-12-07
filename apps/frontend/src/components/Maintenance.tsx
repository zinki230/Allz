'use client';

import Link from 'next/link';
import { useLocale } from '@/features/locale/components/LocaleProvider';

export default function Maintenance({ path }: { path?: string }) {
  const { t } = useLocale();

  return (
    <main className="maintenance__main">
      <section className="maintenance__card">
        <span className="maintenance__logo">
          <img src="/images/logo.png" alt="" width={44} height={44} />
          Allz
        </span>
        <p className="maintenance__eyebrow">{t('maintenance.label')}</p>
        <h1 className="maintenance__title">{t('maintenance.title')}</h1>
        <p className="maintenance__text">{t('maintenance.text')}</p>
        {path ? <span className="maintenance__path">{path}</span> : null}
        <div>
          <Link className="btn btn--solid" href="/">
            {t('maintenance.back')}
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
              <path d="M5 12h13M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </section>
    </main>
  );
}
