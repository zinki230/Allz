import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Livraison et retours Allz',
  description: 'Zones, délais, frais de livraison et procédure de retour au Cameroun.',
};

export default function Page() {
  return <InfoPage slug="livraison" />;
}
