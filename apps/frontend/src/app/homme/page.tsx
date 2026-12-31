import type { Metadata } from 'next';
import Shop from '@/components/Shop';
import { getCatalog } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Chaussures homme',
  description:
    'Découvrez la sélection Allz de chaussures et sneakers pour homme. Choisissez votre pointure et commandez au Cameroun.',
  alternates: { canonical: '/homme' },
};

export default async function Page() {
  const catalog = await getCatalog();
  return <Shop catalog={catalog} audience="Homme" />;
}
