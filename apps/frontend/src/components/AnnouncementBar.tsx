'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAnnouncements } from '@/lib/announcements';

const HIDDEN_KEY = 'allz_announcements_hidden_v1';

function readHidden(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(HIDDEN_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === 'string')
      : [];
  } catch {
    return [];
  }
}

export default function AnnouncementBar() {
  const announcements = useAnnouncements();
  const [hidden, setHidden] = useState<string[]>([]);
  const barRef = useRef<HTMLDivElement>(null);

  const visible = announcements.filter((item) => item.active && !hidden.includes(item.id));
  const hasVisible = visible.length > 0;

  // Les annonces fermées restent masquées après actualisation.
  useEffect(() => {
    setHidden(readHidden());
  }, []);

  // L'en-tête de l'accueil est superposé à la bannière : on le décale de la
  // hauteur réelle du bandeau pour que les liens et la croix restent cliquables.
  useEffect(() => {
    const root = document.documentElement;
    if (!hasVisible) {
      root.style.setProperty('--announce-height', '0px');
      return undefined;
    }
    const element = barRef.current;
    if (!element) return undefined;
    const update = () => {
      root.style.setProperty('--announce-height', `${element.offsetHeight}px`);
    };
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(element);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      root.style.setProperty('--announce-height', '0px');
    };
  }, [hasVisible]);

  function dismiss(id: string) {
    setHidden((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
      } catch {
        // Stockage indisponible : l'annonce reste fermée pour la page en cours.
      }
      return next;
    });
  }

  if (!hasVisible) return null;

  return (
    <div className="announce" ref={barRef} role="region" aria-label="Annonces">
      {visible.map((item) => (
        <div className={`announce__item is-${item.tone}`} key={item.id}>
          <p className="announce__text">
            <strong>{item.title}</strong>
            <span>{item.message}</span>
          </p>
          {item.link ? (
            <Link className="announce__link" href={item.link}>
              Voir
            </Link>
          ) : null}
          <button
            className="announce__close"
            type="button"
            aria-label={`Masquer l'annonce ${item.title}`}
            onClick={() => dismiss(item.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
