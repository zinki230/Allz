import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Livraison et retours au Cameroun',
  description:
    'Consultez les informations Allz sur la livraison, les zones desservies, les frais et les retours au Cameroun.',
  alternates: { canonical: '/livraison' },
};

export default function Page() {
  return <InfoPage slug="livraison" />;
}
