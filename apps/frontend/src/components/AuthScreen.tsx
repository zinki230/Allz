'use client';

import LoginForm from '@/components/LoginForm';
import SignupForm from '@/components/SignupForm';
import { useLocale } from '@/components/LocaleProvider';
import { useAuth } from '@/components/AuthProvider';
import { GoogleLogin } from '@react-oauth/google';
import { useState } from 'react';
import { continueAfterAuth } from '@/lib/session';
import type { MessageKey } from '@/lib/i18n';

export default function AuthScreen({ mode, next }: { mode: 'login' | 'signup'; next: string }) {
  const { t } = useLocale();
  const { signInWithGoogle, isReady } = useAuth();
  const [googleError, setGoogleError] = useState<MessageKey | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const isLogin = mode === 'login';

  // Attend la restauration de session avant de lancer une nouvelle connexion.
  if (!isReady) return <p role="status">{t('auth.connecting')}</p>;

  return (
    <div className={`auth auth--${isLogin ? 'login' : 'signup'}`}>
      <div className="auth__scrim" />

      <div className="wrap auth__inner">
        <img className="auth__logo" src="/images/logo.png" alt="Allz" width={120} height={120} />
        <h1 className="auth__heading">{t(isLogin ? 'auth.loginHeading' : 'auth.signupHeading')}</h1>
        <p className="auth__sub">{t(isLogin ? 'auth.loginSub' : 'auth.signupSub')}</p>

        <div className="auth__card">
          <div className="auth__providers">
            {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
              <GoogleLogin
                onSuccess={async (response) => {
                  if (!response.credential) {
                    setGoogleError('auth.errorGoogleSignIn');
                    return;
                  }
                  setGoogleError(null);
                  setGoogleBusy(true);
                  const failure = await signInWithGoogle(response.credential);
                  setGoogleBusy(false);
                  if (failure) setGoogleError(failure as MessageKey);
                  else continueAfterAuth(next);
                }}
                onError={() => setGoogleError('auth.errorGoogleSignIn')}
              />
            ) : null}
            {googleBusy ? <p role="status">{t('auth.connecting')}</p> : null}
            {googleError ? (
              <p className="auth__error" role="alert">
                {t(googleError)}
              </p>
            ) : null}
          </div>

          <div className="auth__divider">{t('auth.or')}</div>

          {isLogin ? <LoginForm next={next} /> : <SignupForm next={next} />}
        </div>
      </div>
    </div>
  );
}
