import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Questions fréquentes',
  description:
    'Réponses aux questions fréquentes sur les produits Allz, les pointures, les commandes WhatsApp, la livraison et les retours.',
  alternates: { canonical: '/faq' },
};

export default function Page() {
  return <InfoPage slug="faq" />;
}
