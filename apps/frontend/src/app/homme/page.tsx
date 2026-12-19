import type { Metadata } from 'next';
import Shop from '@/components/Shop';
import { getCatalog } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Homme Allz',
  description: 'Chaussures et sneakers pour homme sur Allz.',
};

export default async function Page() {
  const catalog = await getCatalog();
  return <Shop catalog={catalog} audience="Homme" />;
}
