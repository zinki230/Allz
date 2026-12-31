import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: 'Données collectées, durée de conservation et droits des clients Allz.',
  alternates: { canonical: '/confidentialite' },
};

export default function Page() {
  return <InfoPage slug="confidentialite" />;
}
