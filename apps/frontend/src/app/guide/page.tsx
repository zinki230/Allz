import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Guide des pointures',
  description: 'Conseils pour mesurer votre pied et choisir la bonne pointure de chaussures Allz.',
  alternates: { canonical: '/guide' },
};

export default function Page() {
  return <InfoPage slug="guide" />;
}
