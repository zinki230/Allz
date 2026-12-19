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
  ADMIN_EMAIL,
  ADMIN_NAME,
  ADMIN_PASSWORD,
  checkStoredPassword,
  clearSession,
  nameFromEmail,
  rememberAccount,
  parseSessionUser,
  sessionServerSnapshot,
  sessionSnapshot,
  subscribeSession,
  validateCredentials,
  writeSession,
  type SessionUser,
} from '@/lib/session';
import { findStaffByEmail } from '@/lib/admin-store';
import { readStoredAccount } from '@/lib/session';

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
    if (normalized === ADMIN_EMAIL) {
      const stored = checkStoredPassword(normalized, password);
      const ok = stored === null ? password === ADMIN_PASSWORD : stored;
      if (!ok) return 'auth.errorWrongCredentials';
      if (stored === null) rememberAccount(normalized, password, ADMIN_NAME, 'admin');
      writeSession({ id: normalized, name: ADMIN_NAME, email: normalized, role: 'admin' });
      return null;
    }
    const staff = findStaffByEmail(normalized);
    const stored = checkStoredPassword(normalized, password);
    if (stored === false) return 'auth.errorWrongCredentials';
    if (stored === null) {
      if (staff) {
        if (password !== 'allz2026') return 'auth.errorWrongCredentials';
        rememberAccount(
          normalized,
          password,
          staff.name,
          staff.role === 'affilie' ? 'affilie' : staff.role,
        );
      } else {
        rememberAccount(normalized, password, nameFromEmail(normalized), 'client');
      }
    }
    const name = staff?.name ?? nameFromEmail(normalized);
    const role = staff ? (staff.role === 'affilie' ? 'affilie' : staff.role) : 'client';
    const storedAccount = readStoredAccount(normalized);
    const mustChangePassword = storedAccount?.mustChangePassword ?? Boolean(staff);
    writeSession({
      id: normalized,
      name,
      email: normalized,
      role: role as NonNullable<SessionUser['role']>,
      mustChangePassword,
    });
    return null;
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) return 'auth.errorInvalidName';

    const error = validateCredentials(email, password);
    if (error) return error;

    const normalized = email.trim().toLowerCase();
    if (normalized === ADMIN_EMAIL) return 'auth.errorEmailTaken';
    rememberAccount(normalized, password, trimmedName, 'client');
    writeSession({ id: normalized, name: trimmedName, email: normalized, role: 'client' });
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
