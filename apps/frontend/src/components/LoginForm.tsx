'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { useLocale } from '@/components/LocaleProvider';
import type { MessageKey } from '@/lib/i18n';
import { isAdminUser } from '@/lib/session';

export default function LoginForm({ next }: { next: string }) {
  const { t } = useLocale();
  const { user, signIn, signOut } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    const failure = await signIn(
      String(data.get('email') ?? ''),
      String(data.get('password') ?? ''),
    );
    setBusy(false);

    if (failure) {
      setError(failure as MessageKey);
      return;
    }
    router.replace(next);
  }

  if (user) {
    const wantsAdmin = next === '/admin' || next.startsWith('/admin/');
    if (wantsAdmin && !isAdminUser(user)) {
      return (
        <div className="auth__connected">
          <p className="auth__notice">
            {t('auth.adminRequired')}
            <span className="auth__notice-mail">
              {t('auth.signedInAs')} {user.email}
            </span>
          </p>
          <button className="auth__submit" type="button" onClick={signOut}>
            {t('auth.logout')}
          </button>
        </div>
      );
    }
    return (
      <div className="auth__connected">
        <p className="auth__notice">
          {t('auth.signedInAs')} <strong>{user.name}</strong>
          <span className="auth__notice-mail">{user.email}</span>
        </p>
        <button className="auth__submit" type="button" onClick={() => router.replace(next)}>
          {t('auth.continue')}
        </button>
        <button className="auth__linkbtn" type="button" onClick={signOut}>
          {t('auth.logout')}
        </button>
      </div>
    );
  }

  return (
    <>
      <form className="auth__form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field__label">{t('auth.email')}</span>
          <input
            className="field__input"
            type="email"
            name="email"
            placeholder="macalonanaada28@gmail.com"
            autoComplete="email"
            required
          />
        </label>

        <label className="field field--password">
          <span className="field__label">{t('auth.password')}</span>
          <input
            className="field__input"
            type="password"
            name="password"
            placeholder="••••••••••"
            autoComplete="current-password"
            minLength={6}
            required
          />
          <span className="field__reveal" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx={12} cy={12} r={3} />
            </svg>
          </span>
        </label>

        <div className="auth__row">
          <span />
          <Link className="auth__link" href="/mot-de-passe-oublie">
            {t('auth.forgot')}
          </Link>
        </div>

        {error ? (
          <p className="auth__error" role="alert">
            {t(error)}
          </p>
        ) : null}

        <button className="auth__submit" type="submit" disabled={busy}>
          {busy ? t('auth.connecting') : t('auth.login')}
        </button>
      </form>

      <p className="auth__switch">
        {t('auth.noAccount')}{' '}
        <Link href={`/inscription?next=${encodeURIComponent(next)}`}>{t('auth.signup')}</Link>
      </p>
    </>
  );
}
