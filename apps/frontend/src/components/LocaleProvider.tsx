'use client';

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { translate, translateValue, type Locale, type MessageKey } from '@/lib/i18n';

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  tv: (value: string) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

const STORAGE_KEY = 'allz-locale';
const LOCALE_EVENT = 'allz:locale';

function readLocale(): Locale {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'en' ? 'en' : 'fr';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(LOCALE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(LOCALE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/**
 * Le snapshot serveur est toujours « fr » : le premier rendu client est donc
 * identique au HTML SSR. La langue mémorisée est appliquée juste après
 * l'hydratation via `useSyncExternalStore`, sans mismatch.
 */
export default function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, readLocale, () => 'fr' as Locale);

  const setLocale = useCallback((next: Locale) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    window.dispatchEvent(new Event(LOCALE_EVENT));
  }, []);

  // Ouvre le site dans la langue par défaut du navigateur si aucune langue n'est mémorisée.
  useEffect(() => {
    if (window.localStorage.getItem(STORAGE_KEY)) return;
    const browserLocale: Locale = navigator.language.toLowerCase().startsWith('en') ? 'en' : 'fr';
    if (browserLocale !== locale) setLocale(browserLocale);
  }, [locale, setLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  );

  const tv = useCallback((value: string) => translateValue(locale, value), [locale]);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t, tv }}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error('useLocale must be used inside LocaleProvider');
  }
  return context;
}
