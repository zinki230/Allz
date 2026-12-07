'use client';

import Link from 'next/link';
import ClientEffects from '@/components/ClientEffects';
import LoginForm from '@/features/auth/components/LoginForm';
import SignupForm from '@/features/auth/components/SignupForm';
import { useLocale } from '@/features/locale/components/LocaleProvider';

export default function AuthScreen({ mode, next }: { mode: 'login' | 'signup'; next: string }) {
  const { t } = useLocale();
  const isLogin = mode === 'login';

  return (
    <div className={`auth auth--${isLogin ? 'login' : 'signup'}`}>
      <ClientEffects />
      <div className="auth__scrim" />

      <div className="wrap auth__inner">
        <h1 className="auth__heading">{t(isLogin ? 'auth.loginHeading' : 'auth.signupHeading')}</h1>
        <p className="auth__sub">{t(isLogin ? 'auth.loginSub' : 'auth.signupSub')}</p>

        <div className="auth__card">
          <div className="auth__providers">
            <Link
              className="auth__provider"
              href="/maintenance"
              aria-label={t(isLogin ? 'auth.loginApple' : 'auth.signupApple')}
            >
              <img src="/images/apple.png" alt="" />
            </Link>
            <Link
              className="auth__provider"
              href="/maintenance"
              aria-label={t(isLogin ? 'auth.loginGoogle' : 'auth.signupGoogle')}
            >
              <img src="/images/google.png" alt="" />
            </Link>
          </div>

          <div className="auth__divider">{t('auth.or')}</div>

          {isLogin ? <LoginForm next={next} /> : <SignupForm next={next} />}
        </div>
      </div>
    </div>
  );
}
