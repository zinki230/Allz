import type { Metadata } from 'next';
import MyOrders from '@/components/MyOrders';

export const metadata: Metadata = {
  title: 'Mes commandes',
  robots: { index: false, follow: false },
};

export default function CommandesPage() {
  return <MyOrders />;
}
