'use client';

import { useSyncExternalStore } from 'react';

/**
 * Annonces et promotions affichées sur le site public.
 * Stockées dans le navigateur pour la démonstration ; le backend devra
 * exposer `GET/PUT /api/admin/announcements` et `GET /api/announcements`.
 */

export type AnnouncementTone = 'promo' | 'info';

export type Announcement = {
  id: string;
  title: string;
  message: string;
  link: string;
  tone: AnnouncementTone;
  active: boolean;
  createdAt: string;
};

const KEY = 'allz_announcements_v1';
const EVENT = 'allz:announcements';

const defaultList: Announcement[] = [
  {
    id: 'promo-fin-annee',
    title: "Promo de fin d'année",
    message: '-15% sur votre premier achat avec le code ALLZ15.',
    link: '/boutique',
    tone: 'promo',
    active: true,
    createdAt: '19/12/2026',
  },
];

const defaultRaw = JSON.stringify(defaultList);

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function snapshot(): string {
  return window.localStorage.getItem(KEY) ?? defaultRaw;
}

function serverSnapshot(): string {
  return defaultRaw;
}

export function readAnnouncements(): Announcement[] {
  if (typeof window === 'undefined') return defaultList;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    return Array.isArray(parsed) ? (parsed as Announcement[]) : defaultList;
  } catch {
    return defaultList;
  }
}

function write(list: Announcement[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}

export function useAnnouncements(): Announcement[] {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  try {
    const parsed = JSON.parse(raw) as Announcement[];
    return Array.isArray(parsed) ? parsed : defaultList;
  } catch {
    return defaultList;
  }
}

export function addAnnouncement(input: {
  title: string;
  message: string;
  link: string;
  tone: AnnouncementTone;
}): string | null {
  if (input.title.trim().length < 2) return 'Indiquez un titre (2 caractères minimum).';
  if (input.message.trim().length < 3) return 'Indiquez un message.';
  const list = readAnnouncements();
  const item: Announcement = {
    id: `annonce-${Date.now()}`,
    title: input.title.trim(),
    message: input.message.trim(),
    link: input.link.trim(),
    tone: input.tone,
    active: true,
    createdAt: new Date().toLocaleDateString('fr-FR'),
  };
  write([item, ...list]);
  return null;
}

export function removeAnnouncement(id: string): void {
  write(readAnnouncements().filter((item) => item.id !== id));
}

export function toggleAnnouncement(id: string): void {
  write(
    readAnnouncements().map((item) => (item.id === id ? { ...item, active: !item.active } : item)),
  );
}
