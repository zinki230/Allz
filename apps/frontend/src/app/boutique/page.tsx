import Shop from '@/components/Shop';
import { getCatalog } from '@/lib/catalog';

export async function generateMetadata() {
  return {
    title: 'Boutique de chaussures',
    description:
      'Parcourez les chaussures Allz pour femmes, hommes et enfants : sandales, talons, baskets et mocassins. Choisissez votre pointure et commandez au Cameroun.',
    alternates: { canonical: '/boutique' },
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
