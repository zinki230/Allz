import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Questions fréquentes Allz',
  description: 'Livraison, pointures, paiement et retours : les réponses aux questions fréquentes.',
};

export default function Page() {
  return <InfoPage slug="faq" />;
}
