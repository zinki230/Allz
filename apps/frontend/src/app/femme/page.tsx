import type { Metadata } from 'next';
import Shop from '@/components/Shop';
import { getCatalog } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Chaussures femme',
  description:
    'Découvrez les chaussures femme Allz : sandales, mules, talons et modèles du quotidien. Livraison à Douala et Yaoundé.',
  alternates: { canonical: '/femme' },
};

export default async function Page() {
  const catalog = await getCatalog();
  return <Shop catalog={catalog} audience="Femme" />;
}
