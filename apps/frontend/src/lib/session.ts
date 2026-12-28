/**
 * Session utilisateur — implémentation locale (démo) en attendant l'API.
 *
 * Le cookie `allz_session` sert de source de vérité au middleware : sa simple
 * présence autorise l'accès à `/boutique`, `/panier`, `/favoris` et `/compte`.
 *
 * Quand le backend sera branché :
 *   1. `signIn` / `signUp` appelleront `POST /api/auth/login|register` ;
 *   2. le cookie sera posé **par le serveur** en `httpOnly` + `Secure` ;
 *   3. `readSessionUser` sera remplacé par `GET /api/auth/me`.
 * Le middleware, lui, ne change pas : il vérifie toujours la présence du cookie.
 */

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role?: 'admin' | 'client' | 'livreur' | 'affilie' | 'comptable';
  roles?: string[];
  mustChangePassword?: boolean;
};

/**
 * Compte administrateur de démonstration (front uniquement).
 * À supprimer quand la connexion passera par `/api/auth/login` et les rôles
 * backend (ADMIN, PRODUCT_MANAGER, ORDER_MANAGER).
 */
export const ADMIN_EMAIL = 'admin@allz.cm';
export const ADMIN_PASSWORD = 'allz2026';
export const ADMIN_NAME = 'Franck ZAME';

export function isAdminUser(user: SessionUser | null): boolean {
  return Boolean(
    user &&
    (user.role === 'admin' ||
      user.roles?.some((role) => role === 'ADMIN' || role.endsWith('_MANAGER'))),
  );
}

export function isCourierUser(user: SessionUser | null): boolean {
  return Boolean(user && user.role === 'livreur');
}

export function isDropshipperUser(user: SessionUser | null): boolean {
  return Boolean(user && user.role === 'affilie');
}

export function isComptableUser(user: SessionUser | null): boolean {
  return Boolean(user && user.role === 'comptable');
}

export const SESSION_COOKIE = 'allz_session';
export const USER_STORAGE_KEY = 'allz_user';
const SESSION_EVENT = 'allz:session';
let accessToken: string | undefined;

export function setAccessToken(token: string | undefined): void {
  accessToken = token;
}

export function getAccessToken(): string | undefined {
  return accessToken;
}

/** Chemin de retour sûr : uniquement une route interne. */
export function safeNextPath(next: string | null | undefined, fallback = '/boutique'): string {
  if (
    !next ||
    !next.startsWith('/') ||
    next.startsWith('//') ||
    Array.from(next).some((char) => char === '\\' || char.charCodeAt(0) < 32)
  )
    return fallback;
  const destination = new URL(next, 'https://allz.invalid');
  if (destination.origin !== 'https://allz.invalid') return fallback;
  const authRoutes = ['/connexion', '/inscription', '/verification', '/mot-de-passe-oublie'];
  if (
    authRoutes.some(
      (route) => destination.pathname === route || destination.pathname.startsWith(`${route}/`),
    )
  )
    return fallback;
  return `${destination.pathname}${destination.search}${destination.hash}`;
}

/** Recharge la page après connexion pour que le serveur lise la nouvelle session. */
export function continueAfterAuth(next: string): void {
  window.location.replace(safeNextPath(next));
}

export function parseSessionUser(raw: string): SessionUser | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed?.email || !parsed.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function subscribeSession(onChange: () => void): () => void {
  window.addEventListener(SESSION_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SESSION_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function sessionSnapshot(): string {
  return window.localStorage.getItem(USER_STORAGE_KEY) ?? '';
}

export function sessionServerSnapshot(): string {
  return '';
}

function notify(): void {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function writeSession(user: SessionUser, remember = true): void {
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  const maxAge = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(user.id)}; path=/; samesite=lax; max-age=${maxAge}`;
  notify();
}

export function clearSession(): void {
  window.localStorage.removeItem(USER_STORAGE_KEY);
  document.cookie = `${SESSION_COOKIE}=; path=/; samesite=lax; max-age=0`;
  notify();
}

const ACCOUNTS_KEY = 'allz_accounts_v1';

type StoredAccount = {
  email: string;
  password: string;
  name: string;
  role?: 'admin' | 'client' | 'livreur' | 'affilie' | 'comptable';
  mustChangePassword?: boolean;
};

function readAccounts(): StoredAccount[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ACCOUNTS_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

/** Enregistre le mot de passe local d'un compte (démo, sans backend). */
export function rememberAccount(
  email: string,
  password: string,
  name: string,
  role?: 'admin' | 'client' | 'livreur' | 'affilie' | 'comptable',
  mustChangePassword = false,
): void {
  const normalized = email.trim().toLowerCase();
  const accounts = readAccounts().filter((account) => account.email !== normalized);
  accounts.push({
    email: normalized,
    password,
    name,
    ...(role ? { role } : {}),
    mustChangePassword,
  });
  writeAccounts(accounts);
}

export function readStoredAccount(email: string): StoredAccount | null {
  const normalized = email.trim().toLowerCase();
  return readAccounts().find((account) => account.email === normalized) ?? null;
}

/** Vérifie le mot de passe local. `null` = aucun mot de passe enregistré. */
export function checkStoredPassword(email: string, password: string): boolean | null {
  const normalized = email.trim().toLowerCase();
  const account = readAccounts().find((item) => item.email === normalized);
  if (!account) return null;
  return account.password === password;
}

/**
 * Change le mot de passe du compte connecté.
 * Retourne une clé i18n d'erreur, ou `null` si le changement a réussi.
 */
export function changePassword(
  email: string,
  current: string,
  next: string,
  name: string,
  role?: 'admin' | 'client' | 'livreur' | 'affilie' | 'comptable',
): string | null {
  const normalized = email.trim().toLowerCase();
  const known = checkStoredPassword(normalized, current);
  const fallbackOk = normalized === ADMIN_EMAIL && current === ADMIN_PASSWORD;
  if (known === false || (known === null && !fallbackOk)) {
    return 'account.errorCurrentPassword';
  }
  if (next.length < 6) return 'auth.errorShortPassword';
  rememberAccount(normalized, next, name, role, false);
  return null;
}

/** « jean.dupont@mail.com » → « Jean Dupont » */
export function nameFromEmail(email: string): string {
  const base = email.split('@')[0] ?? 'Client';
  const cleaned = base.replace(/[._-]+/g, ' ').trim();
  if (!cleaned) return 'Client';
  return cleaned.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase());
}

/** Retourne la clé i18n de l'erreur, ou `null` si les identifiants sont valides. */
export function validateCredentials(email: string, password: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return 'auth.errorInvalidEmail';
  if (password.length < 10) return 'auth.errorShortPassword';
  return null;
}
