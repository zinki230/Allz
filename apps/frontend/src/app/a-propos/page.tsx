import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'À propos d’Allz',
  description: 'Découvrez Allz, sa sélection de chaussures et son service au Cameroun.',
};

export default function AboutPage() {
  return <InfoPage slug="about" />;
}
