import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Conditions générales de vente',
  description:
    'Consultez les conditions Allz relatives aux commandes, à leur confirmation sur WhatsApp, à la livraison et aux retours.',
  alternates: { canonical: '/conditions' },
};

export default function Page() {
  return <InfoPage slug="conditions" />;
}
