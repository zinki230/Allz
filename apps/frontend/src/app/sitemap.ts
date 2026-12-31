import type { MetadataRoute } from 'next';
import { getCatalog } from '@/lib/catalog';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://allz-store.com').replace(/\/$/, '');

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog().catch(() => null);
  const now = new Date();

  const staticRoutes = [
    { path: '/', priority: 1 },
    { path: '/boutique', priority: 0.9 },
    { path: '/homme', priority: 0.8 },
    { path: '/femme', priority: 0.8 },
    { path: '/enfants', priority: 0.8 },
    { path: '/guide', priority: 0.5 },
    { path: '/livraison', priority: 0.5 },
    { path: '/faq', priority: 0.5 },
    { path: '/contact', priority: 0.4 },
    { path: '/a-propos', priority: 0.6 },
    { path: '/conditions', priority: 0.3 },
    { path: '/confidentialite', priority: 0.3 },
  ].map((route) => ({
    url: `${SITE}${route.path}`,
    lastModified: now,
    priority: route.priority,
  }));

  const productRoutes = (catalog?.products ?? []).map((product) => ({
    url: `${SITE}/produit/${product.id}`,
    lastModified: now,
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRoutes];
}
