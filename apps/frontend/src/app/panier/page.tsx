import CartView from '@/components/CartView';
import { getCatalog } from '@/lib/catalog';

export const metadata = {
  title: 'Mon panier Allz',
  robots: { index: false, follow: false },
};

export default async function PanierPage() {
  const catalog = await getCatalog();
  return <CartView catalog={catalog} />;
}
