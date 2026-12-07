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
};

export const SESSION_COOKIE = 'allz_session';
export const USER_STORAGE_KEY = 'allz_user';
const SESSION_EVENT = 'allz:session';

/** Chemin de retour sûr : uniquement une route interne. */
export function safeNextPath(next: string | null | undefined, fallback = '/boutique'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return fallback;
  return next;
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
  if (password.length < 6) return 'auth.errorShortPassword';
  return null;
}
