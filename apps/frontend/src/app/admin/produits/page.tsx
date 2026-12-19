import { Suspense } from 'react';
import AdminProducts from '@/components/admin/AdminProducts';

export default function AdminProduitsPage() {
  return (
    <Suspense fallback={null}>
      <AdminProducts />
    </Suspense>
  );
}
