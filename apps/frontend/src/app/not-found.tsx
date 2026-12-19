'use client';

import Link from 'next/link';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { useLocale } from '@/components/LocaleProvider';

export default function NotFound() {
  const { t } = useLocale();

  return (
    <div className="info-page">
      <Header variant="shop" />
      <main className="wrap info">
        <div className="notfound">
          <p className="notfound__code">404</p>
          <h1 className="notfound__title">{t('notfound.title')}</h1>
          <p className="notfound__text">{t('notfound.text')}</p>
          <div className="notfound__actions">
            <Link className="contact__btn" href="/">
              {t('notfound.home')}
            </Link>
            <Link className="account__logout" href="/boutique">
              {t('notfound.shop')}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
