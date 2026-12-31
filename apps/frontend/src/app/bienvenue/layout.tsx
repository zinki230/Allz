import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bienvenue chez Allz',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
