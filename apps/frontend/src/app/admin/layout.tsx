import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import AdminShell from '@/components/admin/AdminShell';

export const metadata: Metadata = {
  title: 'Administration Allz',
  description: 'Backoffice Allz : aperçu, produits, commandes, clients et paramètres.',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
