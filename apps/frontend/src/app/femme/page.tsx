import type { Metadata } from 'next';
import Shop from '@/components/Shop';
import { getCatalog } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Femme Allz',
  description: 'Chaussures, talons et sandales pour femme sur Allz.',
};

export default async function Page() {
  const catalog = await getCatalog();
  return <Shop catalog={catalog} audience="Femme" />;
}
