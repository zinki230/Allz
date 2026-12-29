'use client';

import { useSyncExternalStore } from 'react';
import { infoPages, type InfoPageContent, type InfoSlug, type LocalizedText } from '@/lib/content';

/**
 * Contenus du service client (coordonnées + pages d'information).
 *
 * Modifiables dans `/admin/contenu`, conservés dans `localStorage` pour la
 * démonstration. Le backend devra exposer `GET/PUT /api/content` et
 * `GET/PUT /api/admin/content/{slug}` — voir docs/frontend/backoffice.md.
 */

export type SocialLink = {
  label: string;
  url: string;
};

export type SupportSettings = {
  hours: LocalizedText;
  channels: LocalizedText;
  email: string;
  phone: string;
};

export type SiteContent = {
  support: SupportSettings;
  socials: SocialLink[];
  pages: Record<InfoSlug, InfoPageContent>;
};

export const SOCIAL_LABELS = ['Facebook', 'Instagram', 'TikTok', 'X'] as const;

export const INFO_SLUGS: InfoSlug[] = [
  'about',
  'faq',
  'guide',
  'livraison',
  'conditions',
  'confidentialite',
];

export const INFO_LABELS: Record<InfoSlug, string> = {
  about: 'À propos',
  faq: 'FAQ',
  guide: 'Guide des tailles',
  livraison: 'Livraison et retours',
  conditions: 'Conditions générales',
  confidentialite: 'Confidentialité',
};

const KEY = 'allz_site_content_v1';
const EVENT = 'allz:content';

let defaultCache: SiteContent | null = null;
let defaultRaw = '';

export function defaultSiteContent(): SiteContent {
  if (!defaultCache) {
    defaultCache = {
      support: {
        hours: { fr: 'Lundi au samedi, de 8 h à 18 h.', en: 'Monday to Saturday, 8 am to 6 pm.' },
        channels: {
          fr: 'WhatsApp : +237 6 74 00 00 00',
          en: 'WhatsApp: +237 6 74 00 00 00',
        },
        email: 'contact@allz.cm',
        phone: '+237 6 74 00 00 00',
      },
      socials: [
        { label: 'Facebook', url: 'https://www.facebook.com/allz' },
        { label: 'Instagram', url: 'https://www.instagram.com/allz' },
        { label: 'TikTok', url: 'https://www.tiktok.com/@allz' },
        { label: 'X', url: 'https://x.com/allz' },
      ],
      pages: infoPages,
    };
    defaultRaw = JSON.stringify(defaultCache);
  }
  return defaultCache;
}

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

/** Complète un contenu enregistré par une version plus ancienne (champs manquants). */
export function mergeSiteContent(parsed: Partial<SiteContent> | null | undefined): SiteContent {
  const base = defaultSiteContent();
  if (!parsed) return base;
  return {
    support: { ...base.support, ...(parsed.support ?? {}) },
    socials:
      Array.isArray(parsed.socials) && parsed.socials.length > 0 ? parsed.socials : base.socials,
    pages: { ...base.pages, ...(parsed.pages ?? {}) },
  };
}

export function readSiteContent(): SiteContent {
  if (typeof window === 'undefined') return defaultSiteContent();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? mergeSiteContent(JSON.parse(raw) as Partial<SiteContent>) : defaultSiteContent();
  } catch {
    return defaultSiteContent();
  }
}

export function saveSiteContent(content: SiteContent): void {
  window.localStorage.setItem(KEY, JSON.stringify(content));
  window.dispatchEvent(new Event(EVENT));
}

export function resetSiteContent(): void {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function useSiteContent(): SiteContent {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  try {
    return mergeSiteContent(JSON.parse(raw) as Partial<SiteContent>);
  } catch {
    return defaultSiteContent();
  }
}
