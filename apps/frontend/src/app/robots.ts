import type { MetadataRoute } from 'next';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://allz-store.com').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/compte',
          '/panier',
          '/commande',
          '/commandes',
          '/favoris',
          '/connexion',
          '/inscription',
          '/verification',
          '/mot-de-passe-oublie',
          '/bienvenue',
          '/livreur',
          '/dropshipper',
          '/comptable',
        ],
      },
    ],
    host: SITE,
    sitemap: `${SITE}/sitemap.xml`,
  };
}
