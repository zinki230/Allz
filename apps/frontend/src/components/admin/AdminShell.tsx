'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/components/AuthProvider';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { useDebouncedValue } from '@/lib/hooks';
import { isAdminUser } from '@/lib/session';

const NAV = [
  { href: '/admin', label: 'Aperçu' },
  { href: '/admin/accueil', label: "Page d'accueil" },
  { href: '/admin/produits', label: 'Produits' },
  { href: '/admin/stock', label: 'Stock' },
  { href: '/admin/filtres', label: 'Filtres' },
  { href: '/admin/annonces', label: 'Annonces' },
  { href: '/admin/commandes', label: 'Commandes' },
  { href: '/admin/livraisons', label: 'Livraisons' },
  { href: '/admin/zones', label: 'Zones' },
  { href: '/admin/clients', label: 'Clients' },
  { href: '/admin/equipe', label: 'Équipe' },
  { href: '/admin/contenu', label: 'Service client' },
  { href: '/admin/notifications', label: 'Notifications' },
  { href: '/admin/affilies', label: 'Affiliés' },
  { href: '/admin/rapports', label: 'Rapports' },
  { href: '/admin/parametres', label: 'Paramètres' },
];

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const lastPushed = useRef<string | null>(null);

  // Recherche au fil de la frappe : on filtre les produits sans valider.
  useEffect(() => {
    if (lastPushed.current === null) {
      lastPushed.current = debouncedQuery;
      return;
    }
    if (lastPushed.current === debouncedQuery) return;
    lastPushed.current = debouncedQuery;
    const target = debouncedQuery.trim()
      ? `/admin/produits?q=${encodeURIComponent(debouncedQuery.trim())}`
      : '/admin/produits';
    router.replace(target);
  }, [debouncedQuery, router]);

  const name = user?.name ?? 'Franck ZAME';
  const email = user?.email ?? 'franckzame@gmail.com';

  function handleSignOut() {
    setMenuOpen(false);
    signOut();
    router.push('/connexion?next=%2Fadmin');
  }

  if (!isAdminUser(user)) {
    return (
      <div className="admin-denied">
        <div className="admin-denied__card">
          <img src="/images/logo.png" alt="Allz" width={72} height={72} />
          <h1>Accès réservé à l&apos;administrateur</h1>
          <p>Connectez-vous avec le compte administrateur Allz pour ouvrir le backoffice.</p>
          <div className="admin-denied__actions">
            {user ? (
              <button className="admin-btn admin-btn--ghost" type="button" onClick={signOut}>
                Se déconnecter
              </button>
            ) : null}
            <Link className="admin-btn admin-btn--solid" href="/connexion?next=%2Fadmin">
              Se connecter
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin">
      <aside className="admin__side">
        <Link className="admin__brand" href="/admin" aria-label="Allz — Administration">
          <img src="/images/logo.png" alt="" width={56} height={56} />
          <span>Allz</span>
        </Link>

        <nav className="admin__nav" aria-label="Navigation administration">
          {NAV.map((item) => {
            const active =
              item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                className={`admin__nav-link${active ? ' is-active' : ''}`}
                href={item.href}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="admin__main">
        <header className="admin__top">
          <form
            className="admin__search"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              router.push(
                `/admin/produits${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`,
              );
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx={11} cy={11} r={7} />
              <path d="M20 20l-3.2-3.2" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher"
              aria-label="Rechercher dans l'administration"
            />
          </form>

          <Link className="admin-btn admin-btn--ghost" href="/">
            Retour à la boutique
          </Link>

          <LanguageSwitcher />

          <div className="admin__user">
            <button
              className="admin__user-btn"
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="admin__avatar" aria-hidden="true">
                {initials(name)}
              </span>
              <span className="admin__user-info">
                <strong>{name}</strong>
                <span>{email}</span>
              </span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {menuOpen ? (
              <div className="admin__user-menu" role="menu">
                <Link href="/" role="menuitem" onClick={() => setMenuOpen(false)}>
                  Retour à la boutique
                </Link>
                <Link href="/admin/parametres" role="menuitem" onClick={() => setMenuOpen(false)}>
                  Paramètres
                </Link>
                {user ? (
                  <button type="button" role="menuitem" onClick={handleSignOut}>
                    Se déconnecter
                  </button>
                ) : (
                  <Link
                    href="/connexion?next=%2Fadmin"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    Se connecter
                  </Link>
                )}
              </div>
            ) : null}
          </div>
        </header>

        <main className="admin__content">{children}</main>
      </div>
    </div>
  );
}
