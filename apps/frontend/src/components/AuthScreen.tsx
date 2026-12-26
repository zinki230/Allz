'use client';

import Link from 'next/link';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { useAuth } from '@/components/AuthProvider';
import LoginForm from '@/components/LoginForm';
import SignupForm from '@/components/SignupForm';
import { useLocale } from '@/components/LocaleProvider';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AuthScreen({ mode, next }: { mode: 'login' | 'signup'; next: string }) {
  const { t } = useLocale();
  const { signInWithGoogle } = useAuth();
  const router = useRouter();
  const [googleError, setGoogleError] = useState<string | null>(null);
  const isLogin = mode === 'login';

  return (
    <div className={`auth auth--${isLogin ? 'login' : 'signup'}`}>
      <div className="auth__scrim" />

      <div className="wrap auth__inner">
        <img className="auth__logo" src="/images/logo.png" alt="Allz" width={120} height={120} />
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
            {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
              <GoogleLogin
                text={isLogin ? 'signin_with' : 'signup_with'}
                onSuccess={(credential: CredentialResponse) => {
                  if (!credential.credential) {
                    setGoogleError(t('auth.errorGoogleSignIn'));
                    return;
                  }
                  void signInWithGoogle(credential.credential).then((error) => {
                    if (error) setGoogleError(t(error as 'auth.errorGoogleSignIn'));
                    else router.replace(next);
                  });
                }}
                onError={() => setGoogleError(t('auth.errorGoogleSignIn'))}
              />
            ) : (
              <button className="auth__provider" type="button" disabled aria-label={t(isLogin ? 'auth.loginGoogle' : 'auth.signupGoogle')}>
                <img src="/images/google.png" alt="" />
              </button>
            )}
          </div>

          <div className="auth__divider">{t('auth.or')}</div>

          {googleError ? <p className="auth__error" role="alert">{googleError}</p> : null}

          {isLogin ? <LoginForm next={next} /> : <SignupForm next={next} />}
        </div>
      </div>
    </div>
  );
}
