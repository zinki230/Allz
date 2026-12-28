'use client';

import type { ReactNode } from 'react';

type FormToMaintenanceProps = {
  className?: string;
  role?: string;
  children: ReactNode;
};

export default function FormToMaintenance({ className, role, children }: FormToMaintenanceProps) {
  return (
    <form
      className={className}
      role={role}
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
