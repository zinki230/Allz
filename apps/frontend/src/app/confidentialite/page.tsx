import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Politique de confidentialité Allz',
  description: 'Données collectées, durée de conservation et droits des clients Allz.',
};

export default function Page() {
  return <InfoPage slug="confidentialite" />;
}
