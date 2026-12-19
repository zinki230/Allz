'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useLocale } from '@/components/LocaleProvider';
import { downloadReceiptPdf, type Receipt } from '@/lib/receipt';

export default function OrderResult({ success }: { success: boolean }) {
  const { t } = useLocale();
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('allz_last_order_v1');
      if (raw) setReceipt(JSON.parse(raw) as Receipt);
    } catch {
      setReceipt(null);
    }
  }, []);

  return (
    <div className="result-page">
      <Header variant="shop" />
      <main className="wrap result">
        <div className={`result__card${success ? ' result__card--ok' : ' result__card--ko'}`}>
          <span className="result__icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {success ? <path d="M4.5 12.5l5 5 10-11" /> : <path d="M6 6l12 12M18 6L6 18" />}
            </svg>
          </span>
          <h1 className="result__title">
            {success ? t('result.successTitle') : t('result.failureTitle')}
          </h1>
          <p className="result__text">
            {success ? t('result.successText') : t('result.failureText')}
          </p>
          {success && receipt ? (
            <button
              type="button"
              className="result__btn"
              onClick={() => downloadReceiptPdf(receipt)}
              style={{ marginBottom: 12 }}
            >
              Telecharger le recu (PDF)
            </button>
          ) : null}
          {success ? (
            <Link className="result__btn" href="/">
              {t('result.home')}
            </Link>
          ) : (
            <Link className="result__btn" href="/commande">
              {t('result.retry')}
            </Link>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
