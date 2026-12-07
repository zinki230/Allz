import Shop from '@/features/catalog/components/Shop';
import { getCatalog } from '@/features/catalog/lib/catalog';

export async function generateMetadata() {
  return {
    title: 'Boutique — Allz',
    description:
      'Chaussures, mocassins et sneakers pour femmes, hommes et enfants. Collections, nouveautés et promotions.',
  };
}

export default async function BoutiquePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const catalog = await getCatalog();

  return <Shop catalog={catalog} initialQuery={q ?? ''} />;
}
