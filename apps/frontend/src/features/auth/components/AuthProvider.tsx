'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  clearSession,
  nameFromEmail,
  parseSessionUser,
  sessionServerSnapshot,
  sessionSnapshot,
  subscribeSession,
  validateCredentials,
  writeSession,
  type SessionUser,
} from '@/features/auth/lib/session';

type AuthContextValue = {
  user: SessionUser | null;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (name: string, email: string, password: string) => Promise<string | null>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Session côté client (démo). Les méthodes sont déjà asynchrones pour que le
 * passage à l'API (`POST /api/auth/...`) ne change pas la signature.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribeSession, sessionSnapshot, sessionServerSnapshot);
  const user = useMemo(() => parseSessionUser(raw), [raw]);

  const signIn = useCallback(async (email: string, password: string) => {
    const error = validateCredentials(email, password);
    if (error) return error;

    const normalized = email.trim().toLowerCase();
    writeSession({ id: normalized, name: nameFromEmail(normalized), email: normalized });
    return null;
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) return 'auth.errorInvalidName';

    const error = validateCredentials(email, password);
    if (error) return error;

    const normalized = email.trim().toLowerCase();
    writeSession({ id: normalized, name: trimmedName, email: normalized });
    return null;
  }, []);

  const signOut = useCallback(() => {
    clearSession();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: Boolean(user), signIn, signUp, signOut }),
    [user, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé à l'intérieur de <AuthProvider>");
  return context;
}
