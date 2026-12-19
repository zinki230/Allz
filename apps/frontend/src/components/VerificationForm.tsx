'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/components/LocaleProvider';

export default function VerificationForm({ email, next }: { email: string; next: string }) {
  const { t } = useLocale();
  const router = useRouter();
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const [digits, setDigits] = useState(['', '', '', '']);
  const [error, setError] = useState(false);
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  function update(index: number, value: string) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      setDigits((current) => current.map((digit, i) => (i === index ? '' : digit)));
      return;
    }

    setDigits((current) => {
      const update = [...current];
      clean.split('').forEach((char, offset) => {
        if (index + offset < update.length) update[index + offset] = char;
      });
      return update;
    });

    const target = Math.min(index + clean.length, 3);
    inputs.current[target]?.focus();
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (digits.some((digit) => !digit)) {
      setError(true);
      return;
    }
    setError(false);
    setBusy(true);
    // Le backend validera le code (POST /api/auth/verify) avant d'ouvrir la session.
    window.setTimeout(() => router.replace(next), 400);
  }

  return (
    <main className="verify">
      <div className="verify__inner">
        <Link className="verify__back" href="/inscription" aria-label={t('verify.back')}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 5l-7 7 7 7" />
          </svg>
        </Link>

        <h1 className="verify__title">{t('verify.title')}</h1>
        <p className="verify__text">
          {t('verify.text', { email: email || t('verify.defaultEmail') })}
        </p>

        <form className="verify__form" onSubmit={submit} noValidate>
          <div className="verify__code" role="group" aria-label={t('verify.title')}>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(node) => {
                  inputs.current[index] = node;
                }}
                className={`verify__digit${error ? ' is-error' : ''}`}
                value={digit}
                onChange={(event) => update(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={1}
                aria-label={`${t('verify.digit')} ${index + 1}`}
              />
            ))}
          </div>

          {error ? (
            <p className="verify__error" role="alert">
              {t('verify.invalid')}
            </p>
          ) : null}

          <p className="verify__resend">
            {t('verify.noCode')}{' '}
            <button
              type="button"
              onClick={() => {
                setResent(true);
                setError(false);
              }}
            >
              {t('verify.resend')}
            </button>
          </p>
          {resent ? (
            <p className="verify__resent" role="status">
              {t('verify.resent')}
            </p>
          ) : null}

          <button className="verify__submit" type="submit" disabled={busy}>
            {busy ? t('verify.checking') : t('verify.submit')}
          </button>
        </form>
      </div>
    </main>
  );
}
