'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  clearSession,
  getAccessToken,
  parseSessionUser,
  sessionServerSnapshot,
  sessionSnapshot,
  setAccessToken,
  subscribeSession,
  validateCredentials,
  writeSession,
  type SessionUser,
} from '@/lib/session';

type AuthContextValue = {
  user: SessionUser | null;
  isAuthenticated: boolean;
  isReady: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (name: string, email: string, password: string) => Promise<string | null>;
  signInWithGoogle: (credential: string) => Promise<string | null>;
  signOut: () => void;
};

type AuthResult = {
  accessToken: string;
  user: { id: string; email: string; fullName: string; roles?: string[] };
};
const AuthContext = createContext<AuthContextValue | null>(null);
const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

function roleFor(roles: string[] = []): SessionUser['role'] {
  if (roles.includes('ADMIN') || roles.some((role) => role.endsWith('_MANAGER'))) return 'admin';
  if (roles.includes('COURIER')) return 'livreur';
  if (roles.includes('ACCOUNTANT')) return 'comptable';
  if (roles.includes('AFFILIATE')) return 'affilie';
  return 'client';
}

function applyAuth(result: AuthResult) {
  setAccessToken(result.accessToken);
  writeSession({
    id: result.user.id,
    name: result.user.fullName,
    email: result.user.email,
    role: roleFor(result.user.roles) ?? 'client',
    roles: result.user.roles ?? [],
  });
}

async function postAuth(path: string, body: unknown): Promise<AuthResult | null> {
  if (!baseUrl) throw new Error('unavailable');
  const response = await fetch(`${baseUrl}/auth/${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  return (await response.json()) as AuthResult;
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const raw = useSyncExternalStore(subscribeSession, sessionSnapshot, sessionServerSnapshot);
  const user = useMemo(() => parseSessionUser(raw), [raw]);

  useEffect(() => {
    let cancelled = false;
    if (!baseUrl) {
      setIsReady(true);
      return;
    }
    void postAuth('refresh', {})
      .then((result) => {
        if (cancelled) return;
        if (result) applyAuth(result);
        else {
          setAccessToken(undefined);
          clearSession();
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Renouvelle le jeton d'accès avant son expiration (15 min) pour les longues sessions.
  useEffect(() => {
    if (!baseUrl) return;
    let cancelled = false;
    const renew = () => {
      void postAuth('refresh', {})
        .then((result) => {
          if (!cancelled && result) applyAuth(result);
        })
        .catch(() => undefined);
    };
    const timer = window.setInterval(renew, 12 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') renew();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const validation = validateCredentials(email, password);
    if (validation) return validation;
    try {
      const result = await postAuth('login', { email: email.trim().toLowerCase(), password });
      if (!result) return 'auth.errorWrongCredentials';
      applyAuth(result);
      return null;
    } catch {
      return 'auth.errorGoogleUnavailable';
    }
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) return 'auth.errorInvalidName';
      const validation = validateCredentials(email, password);
      if (validation) return validation;
      try {
        if (!baseUrl) return 'auth.errorGoogleUnavailable';
        const response = await fetch(`${baseUrl}/auth/register`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            fullName: trimmedName,
            email: email.trim().toLowerCase(),
            password,
          }),
        });
        if (response.status === 409) return 'auth.errorEmailTaken';
        if (!response.ok) return 'auth.errorGoogleUnavailable';
        return (await signIn(email, password)) ?? null;
      } catch {
        return 'auth.errorGoogleUnavailable';
      }
    },
    [signIn],
  );

  const signOut = useCallback(() => {
    const token = getAccessToken();
    if (baseUrl && token)
      void fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: '{}',
      }).catch(() => undefined);
    setAccessToken(undefined);
    clearSession();
  }, []);

  const signInWithGoogle = useCallback(async (credential: string) => {
    try {
      const result = await postAuth('google', { credential });
      if (!result) return 'auth.errorGoogleSignIn';
      applyAuth(result);
      return null;
    } catch {
      return 'auth.errorGoogleUnavailable';
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isReady,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
    }),
    [user, isReady, signIn, signUp, signInWithGoogle, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé à l'intérieur de <AuthProvider>");
  return context;
}
