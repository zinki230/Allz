import Checkout from '@/components/Checkout';
import { getCatalog } from '@/lib/catalog';

export const metadata = {
  title: 'Commander avec Allz sur WhatsApp',
  robots: { index: false, follow: false },
};

export default async function CommandePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const catalog = await getCatalog();
  const params = await searchParams;
  const value = (key: string) => (typeof params[key] === 'string' ? params[key] : undefined);
  const productId = value('productId');
  const variantId = value('variantId');
  const size = Number(value('size'));
  const quantity = Number(value('quantity'));
  const initialOrder =
    productId && variantId && Number.isFinite(size) && Number.isInteger(quantity) && quantity > 0
      ? { productId, variantId, size, quantity }
      : undefined;
  return <Checkout catalog={catalog} {...(initialOrder ? { initialOrder } : {})} />;
}
