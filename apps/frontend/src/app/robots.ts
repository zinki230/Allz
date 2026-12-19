import type { MetadataRoute } from 'next';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://allz.example').replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/compte', '/panier', '/commande', '/favoris', '/admin'],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
