import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'À propos d’Allz',
  description: 'Découvrez Allz, sa sélection de chaussures et son service au Cameroun.',
  alternates: { canonical: '/a-propos' },
};

export default function AboutPage() {
  return <InfoPage slug="about" />;
}
