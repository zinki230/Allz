import type { Metadata } from 'next';
import FavoritesView from '@/components/FavoritesView';
import { getCatalog } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Mes favoris Allz',
  description: 'Retrouvez les chaussures que vous avez enregistrées sur Allz.',
  robots: { index: false, follow: false },
};

export default async function FavorisPage() {
  const catalog = await getCatalog();
  return <FavoritesView catalog={catalog} />;
}
