'use client';

import { RoleGate } from '@/components/role-gate';
import { SalesPage } from '@/features/sales/sales-page';

export default function Page() {
  return (
    <RoleGate path="/sales">
      <SalesPage />
    </RoleGate>
  );
}
