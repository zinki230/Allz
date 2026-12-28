'use client';

import LoginForm from '@/components/LoginForm';
import SignupForm from '@/components/SignupForm';
import { useLocale } from '@/components/LocaleProvider';
import { useAuth } from '@/components/AuthProvider';
import { GoogleLogin } from '@react-oauth/google';
import { useRouter } from 'next/navigation';

export default function AuthScreen({ mode, next }: { mode: 'login' | 'signup'; next: string }) {
  const { t } = useLocale();
  const router = useRouter();
  const { signInWithGoogle } = useAuth();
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
            <GoogleLogin
              onSuccess={async (response) => {
                if (!response.credential) return;
                const failure = await signInWithGoogle(response.credential);
                if (!failure) router.replace(next);
              }}
              onError={() => undefined}
            />
          </div>

          <div className="auth__divider">{t('auth.or')}</div>

          {isLogin ? <LoginForm next={next} /> : <SignupForm next={next} />}
        </div>
      </div>
    </div>
  );
}
