import type { Metadata } from 'next';
import InfoPage from '@/components/InfoPage';

export const metadata: Metadata = {
  title: 'Guide des tailles Allz',
  description: 'Comment mesurer son pied et choisir sa pointure Allz.',
};

export default function Page() {
  return <InfoPage slug="guide" />;
}
