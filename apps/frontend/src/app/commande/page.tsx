import Checkout from '@/components/Checkout';
import { getCatalog } from '@/lib/catalog';

export const metadata = {
  title: 'Commander via WhatsApp | Allz',
};

export default async function CommandePage() {
  const catalog = await getCatalog();
  return <Checkout catalog={catalog} />;
}
