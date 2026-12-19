import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Conditions générales de vente Allz',
  description: 'Conditions générales de vente Allz : commandes, paiement, responsabilité.',
};

export default function Page() {
  return <InfoPage slug="conditions" />;
}
