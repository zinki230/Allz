import type { Metadata } from 'next';
import Shop from '@/components/Shop';
import { getCatalog } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Chaussures enfant',
  description:
    'Parcourez les chaussures Allz pour enfants, choisissez la pointure adaptée et contactez notre équipe pour commander.',
  alternates: { canonical: '/enfants' },
};

export default async function Page() {
  const catalog = await getCatalog();
  return <Shop catalog={catalog} audience="Enfant" />;
}
