'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/components/LocaleProvider';
import { useCartCount } from '@/lib/cart';

const HIDDEN = [
  '/connexion',
  '/inscription',
  '/verification',
  '/commande',
  '/bienvenue',
  '/maintenance',
  '/hors-ligne',
  '/admin',
];

export default function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useLocale();
  const cartCount = useCartCount();
  const [hidden, setHidden] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });

  if (HIDDEN.some((route) => pathname === route || pathname.startsWith(`${route}/`))) {
    return null;
  }

  const items = [
    {
      href: '/',
      label: t('nav.home'),
      active: pathname === '/',
      icon: <path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6H9.6v6H5a1 1 0 0 1-1-1v-8.8z" />,
    },
    {
      href: '/boutique',
      label: t('nav.shop'),
      active: pathname.startsWith('/boutique') || pathname.startsWith('/produit'),
      icon: (
        <>
          <circle cx={11} cy={11} r={6.4} />
          <path d="m15.8 15.8 4.2 4.2" />
        </>
      ),
    },
    {
      href: '/panier',
      label: t('header.cart'),
      active: pathname.startsWith('/panier'),
      badge: cartCount,
      icon: (
        <>
          <path d="M5.5 8h13l-1.1 11.1a2 2 0 0 1-2 1.9H8.6a2 2 0 0 1-2-1.9L5.5 8z" />
          <path d="M9.2 8V6a2.8 2.8 0 0 1 5.6 0v2" />
        </>
      ),
    },
    {
      href: '/compte',
      label: t('header.account'),
      active: pathname === '/compte' || pathname === '/connexion' || pathname === '/inscription',
      icon: (
        <>
          <circle cx={12} cy={8.2} r={3.4} />
          <path d="M5.2 20.2c.6-3.7 3.4-5.7 6.8-5.7s6.2 2 6.8 5.7" />
        </>
      ),
    },
  ];

  // Masque la barre au défilement vers le bas.
  useEffect(() => {
    let lastY = window.scrollY || document.documentElement.scrollTop;
    function onScroll() {
      const y = window.scrollY || document.documentElement.scrollTop;
      if (y - lastY > 8 && y > 80) setHidden(true);
      else if (lastY - y > 8) setHidden(false);
      lastY = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchmove', onScroll, { passive: true });
    window.addEventListener('wheel', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchmove', onScroll);
      window.removeEventListener('wheel', onScroll);
    };
  }, []);

  // Déplace la bulle orange de façon fluide vers l'onglet actif.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const activeLink = nav.querySelector<HTMLElement>('.tabbar__link.is-active');
    if (!activeLink) return;
    setIndicator({
      left: activeLink.offsetLeft,
      width: activeLink.offsetWidth,
      ready: true,
    });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      className={`tabbar${hidden ? ' tabbar--hidden' : ''}`}
      aria-label={t('nav.home')}
    >
      <span
        className={`tabbar__indicator${indicator.ready ? ' is-ready' : ''}`}
        style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
        aria-hidden="true"
      />
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`tabbar__link${item.active ? ' is-active' : ''}`}
          aria-current={item.active ? 'page' : undefined}
          aria-label={item.label}
        >
          <span className="tabbar__icon">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {item.icon}
            </svg>
            {item.badge ? <span className="tabbar__badge">{item.badge}</span> : null}
          </span>
          <span className="visually-hidden">{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
