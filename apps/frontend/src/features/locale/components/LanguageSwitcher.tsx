'use client';

import { useLocale } from '@/features/locale/components/LocaleProvider';
import { locales, type Locale } from '@/features/locale/lib/i18n';

const LABELS: Record<Locale, string> = { fr: 'FRA', en: 'ENG' };

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useLocale();

  return (
    <span className="lang-switcher">
      <select
        className="lang"
        value={locale}
        aria-label={t('header.language')}
        onChange={(event) => setLocale(event.target.value as Locale)}
      >
        {locales.map((code) => (
          <option key={code} value={code}>
            {LABELS[code]}
          </option>
        ))}
      </select>
      <svg
        className="lang__chevron"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m7 10 5 5 5-5" />
      </svg>
    </span>
  );
}
