import Shop from '@/components/Shop';
import { getCatalog } from '@/lib/catalog';

export async function generateMetadata() {
  return {
    title: 'Boutique Allz',
    description:
      'Chaussures, mocassins et sneakers pour femmes, hommes et enfants. Collections, nouveautés et promotions.',
  };
}

export default async function BoutiquePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string; collection?: string }>;
}) {
  const { q, cat, collection } = await searchParams;
  const catalog = await getCatalog();

  return (
    <Shop
      catalog={catalog}
      initialQuery={q ?? ''}
      initialCategory={(cat ?? '').trim()}
      initialCollection={(collection ?? '').trim()}
    />
  );
}
