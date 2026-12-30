'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AnnouncementBar from '@/components/AnnouncementBar';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import SearchSuggestions from '@/components/SearchSuggestions';
import { useLocale } from '@/components/LocaleProvider';
import { useCartCount } from '@/lib/cart';
import { useSiteContent } from '@/lib/site-content';

type HeaderProps = {
  variant?: 'over' | 'shop';
  active?: 'accueil' | 'boutique';
  filtersOpen?: boolean;
  onToggleFilters?: () => void;
  initialQuery?: string;
  /** Valeur contrôlée par la boutique (recherche au fil de la frappe). */
  query?: string;
  /** Recherche au fil de la frappe (boutique). */
  onQueryChange?: (value: string) => void;
  /** Masque l'icône du panier (page panier). */
  hideCart?: boolean;
  hideSearch?: boolean;
};

const socialIcons = [
  {
    label: 'Facebook',
    path: 'M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5H16.7V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.45-4 4.1v2.3H7.6V13h2.7v8h3.2z',
  },
  {
    label: 'Instagram',
    path: '',
  },
  {
    label: 'TikTok',
    path: 'M16.5 3c.3 2.1 1.5 3.5 3.5 3.7v2.6c-1.3.1-2.5-.3-3.6-1v5.6c0 3.2-2.3 5.1-5 5.1-2.6 0-4.9-1.9-4.9-4.8 0-3 2.5-5 5.6-4.7v2.7c-1.6-.4-2.9.5-2.9 2 0 1.3 1 2.2 2.2 2.2 1.4 0 2.4-1 2.4-2.7V3h2.7z',
  },
  {
    label: 'X',
    path: '',
  },
];

export default function Header({
  variant = 'over',
  active = 'accueil',
  filtersOpen = false,
  onToggleFilters,
  initialQuery = '',
  query,
  onQueryChange,
  hideCart = false,
  hideSearch = false,
}: HeaderProps) {
  const { t } = useLocale();
  const cartCount = useCartCount();
  const { socials } = useSiteContent();
  const [localQuery, setLocalQuery] = useState(initialQuery);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const value = query ?? localQuery;

  // La barre de navigation se masque au défilement vers le bas et revient vers le haut.
  // Sur mobile, une fois la bannière dépassée, elle devient fixe et blanche.
  useEffect(() => {
    if (variant !== 'over') return;
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      const mobile = window.matchMedia('(max-width: 720px)').matches;
      const hero = mobile ? document.querySelector('.hero') : null;
      const heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
      const past = hero ? heroBottom <= 56 : false;
      setPastHero(past);
      if (past) {
        setHidden(false);
        lastY = y;
        return;
      }
      if (y > lastY && y > 80) setHidden(true);
      else if (y < lastY) setHidden(false);
      lastY = y;
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [variant]);

  useEffect(() => {
    if (variant !== 'shop') return;
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  function handleQueryChange(next: string) {
    if (query === undefined) setLocalQuery(next);
    onQueryChange?.(next);
  }

  if (variant === 'shop') {
    return (
      <>
        <AnnouncementBar />
        <header className={`header${scrolled ? ' header--scrolled' : ''}`}>
          <div className="wrap header__inner">
            <Link className="brand" href="/">
              <img className="brand__mark" src="/images/logo.png" alt="" width={57} height={57} />
              <span className="brand__name">Allz</span>
            </Link>

            <div className={`shop-bar${hideSearch ? ' shop-bar--no-search' : ''}`}>
              {!hideSearch && (
                <form className="search" role="search" action="/boutique" method="get">
                  <label className="visually-hidden" htmlFor="shop-search">
                    {t('header.searchLabel')}
                  </label>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    width={23}
                    height={23}
                    aria-hidden="true"
                  >
                    <circle cx={11} cy={11} r={7} />
                    <path d="m16.5 16.5 4 4" strokeLinecap="round" />
                  </svg>
                  <input
                    id="shop-search"
                    name="q"
                    type="search"
                    value={value}
                    placeholder={t('header.searchPlaceholder')}
                    autoComplete="off"
                    enterKeyHint="search"
                    onChange={(event) => handleQueryChange(event.target.value)}
                  />
                  {value ? (
                    <button
                      type="button"
                      className="search__clear"
                      aria-label={t('header.clearSearch')}
                      title={t('header.clearSearch')}
                      onClick={() => handleQueryChange('')}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  ) : null}
                  {onToggleFilters ? (
                    <button
                      type="button"
                      className="search__filter"
                      aria-expanded={filtersOpen}
                      aria-controls="shop-filters"
                      aria-label={t('shop.filters')}
                      onClick={onToggleFilters}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M4 7h10M4 12h16M4 17h6" />
                        <circle cx="16" cy="7" r="2" />
                        <circle cx="8" cy="17" r="2" />
                      </svg>
                    </button>
                  ) : null}
                  <SearchSuggestions
                    query={value}
                    onNavigate={() => {
                      if (query === undefined) setLocalQuery('');
                    }}
                  />
                </form>
              )}

              <LanguageSwitcher />

              <Link className="pill-link" href="/favoris" aria-label={t('header.favorites')}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  width={21}
                  height={21}
                  aria-hidden="true"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span className="pill-link__label">{t('header.favorites')}</span>
              </Link>

              {hideCart ? null : (
                <Link className="pill-link" href="/panier" aria-label={t('header.cart')}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    width={23}
                    height={23}
                    aria-hidden="true"
                  >
                    <path d="M5 7h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7z" />
                    <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                  </svg>
                  <span className="pill-link__label">{t('header.cart')}</span>
                  {cartCount > 0 ? <span className="pill-link__badge">{cartCount}</span> : null}
                </Link>
              )}

              <Link className="avatar" href="/compte" aria-label={t('header.account')}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx={12} cy={8.2} r={3.4} />
                  <path d="M5.2 20.2c.6-3.7 3.4-5.7 6.8-5.7s6.2 2 6.8 5.7" />
                </svg>
              </Link>
            </div>
          </div>
        </header>
      </>
    );
  }

  return (
    <>
      <AnnouncementBar />
      <header
        className={`header header--over${hidden ? ' header--hidden' : ''}${pastHero ? ' header--fixed' : ''}`}
      >
        <div className="wrap header__inner">
          <Link className="brand" href="/">
            <img className="brand__mark" src="/images/logo.png" alt="" width={57} height={57} />
            <span className="brand__name">Allz</span>
          </Link>

          <nav className="nav" aria-label="Navigation principale">
            <Link
              className={`nav__link${active === 'accueil' ? ' is-active' : ''}`}
              href="/"
              aria-current={active === 'accueil' ? 'page' : undefined}
            >
              {t('nav.home')}
            </Link>
            <Link
              className={`nav__link${active === 'boutique' ? ' is-active' : ''}`}
              href="/boutique"
            >
              {t('nav.shop')}
            </Link>
            <Link className="nav__link" href="/homme">
              {t('nav.men')}
            </Link>
            <Link className="nav__link" href="/femme">
              {t('nav.women')}
            </Link>
            <Link className="nav__link" href="/enfants">
              {t('nav.kids')}
            </Link>
          </nav>

          <div className="socials">
            {socials
              .filter((social) => social.url.trim() !== '')
              .map((social) => {
                const icon = socialIcons.find((item) => item.label === social.label);
                return (
                  <a
                    className="socials__link"
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                  >
                    {social.label === 'Instagram' ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      >
                        <rect x={3.5} y={3.5} width={17} height={17} rx={5} />
                        <circle cx={12} cy={12} r={4} />
                        <circle cx={17.2} cy={6.8} r={1} fill="currentColor" stroke="none" />
                      </svg>
                    ) : social.label === 'X' ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M5 4.5 19 19.5M19 4.5 5 19.5" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d={icon?.path ?? ''} />
                      </svg>
                    )}
                  </a>
                );
              })}
          </div>
        </div>
      </header>
    </>
  );
}
