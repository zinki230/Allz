'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useAuth } from '@/components/AuthProvider';
import { useLocale } from '@/components/LocaleProvider';
import { useCartCount } from '@/lib/cart';
import type { MessageKey } from '@/lib/i18n';
import { changePassword, isAdminUser, writeSession } from '@/lib/session';

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

export default function AccountView() {
  const { t } = useLocale();
  const { user, signOut } = useAuth();
  const cartCount = useCartCount();
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState<MessageKey | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  function handleSignOut() {
    signOut();
    router.push('/');
  }

  function handlePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setPasswordSaved(false);
    if (next !== confirm) {
      setPasswordError('account.errorPasswordMismatch');
      return;
    }
    const failure = changePassword(user.email, current, next, user.name, user.role);
    if (failure) {
      setPasswordError(failure as MessageKey);
      return;
    }
    if (user.mustChangePassword) {
      writeSession({ ...user, mustChangePassword: false });
    }
    setPasswordError(null);
    setPasswordSaved(true);
    setCurrent('');
    setNext('');
    setConfirm('');
  }

  return (
    <div className="account-page">
      <Header variant="shop" />
      <main className="wrap account">
        <h1 className="account__title">{t('account.title')}</h1>

        {user ? (
          <>
            <section className="account__card" aria-label={t('account.title')}>
              <span className="account__avatar" aria-hidden="true">
                {initials(user.name)}
              </span>
              <p className="account__hello">{t('account.hello', { name: user.name })}</p>
              <p className="account__mail">{user.email}</p>
              <span className="account__badge">{t('account.member')}</span>
            </section>

            <nav className="account__menu" aria-label={t('account.title')}>
              <Link className="account__item" href="/panier">
                <span>{t('header.cart')}</span>
                <span className="account__end">
                  {cartCount > 0 ? <span className="account__count">{cartCount}</span> : null}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </Link>

              <Link className="account__item" href="/commandes">
                <span>Mes commandes</span>
                <span className="account__end">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </Link>

              {isAdminUser(user) ? (
                <Link className="account__item" href="/admin">
                  <span>Espace admin</span>
                  <span className="account__end">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </Link>
              ) : null}

              <Link className="account__item" href="/boutique">
                <span>{t('account.shop')}</span>
                <span className="account__end">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </Link>

              <Link className="account__item" href="/contact">
                <span>{t('account.help')}</span>
                <span className="account__end">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </Link>
            </nav>

            {user.mustChangePassword ? (
              <p className="auth__error" role="alert">
                Veuillez changer votre mot de passe initial avant de continuer.
              </p>
            ) : null}
            <section className="account__password">
              <h2 className="account__section-title">{t('account.passwordTitle')}</h2>
              <form className="account__form" onSubmit={handlePassword} noValidate>
                <label className="field">
                  <span className="field__label">{t('account.currentPassword')}</span>
                  <input
                    className="field__input"
                    type="password"
                    autoComplete="current-password"
                    value={current}
                    onChange={(event) => setCurrent(event.target.value)}
                    required
                  />
                </label>
                <label className="field">
                  <span className="field__label">{t('account.newPassword')}</span>
                  <input
                    className="field__input"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    value={next}
                    onChange={(event) => setNext(event.target.value)}
                    required
                  />
                </label>
                <label className="field">
                  <span className="field__label">{t('account.confirmPassword')}</span>
                  <input
                    className="field__input"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    required
                  />
                </label>
                {passwordError ? (
                  <p className="auth__error" role="alert">
                    {t(passwordError)}
                  </p>
                ) : null}
                {passwordSaved ? (
                  <p className="account__saved" role="status">
                    {t('account.passwordChanged')}
                  </p>
                ) : null}
                <button className="account__submit" type="submit">
                  {t('account.changePassword')}
                </button>
              </form>
            </section>

            <button className="account__logout" type="button" onClick={handleSignOut}>
              {t('auth.logout')}
            </button>
          </>
        ) : (
          <div className="account__guest">
            <p>{t('account.guest')}</p>
            <Link className="account__login" href="/connexion?next=%2Fcompte">
              {t('auth.login')}
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
