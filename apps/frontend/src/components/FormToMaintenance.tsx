'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

type FormToMaintenanceProps = {
  className?: string;
  role?: string;
  children: ReactNode;
};

export default function FormToMaintenance({ className, role, children }: FormToMaintenanceProps) {
  const router = useRouter();

  return (
    <form
      className={className}
      role={role}
      onSubmit={(event) => {
        event.preventDefault();
        router.push('/maintenance');
      }}
    >
      {children}
    </form>
  );
}
