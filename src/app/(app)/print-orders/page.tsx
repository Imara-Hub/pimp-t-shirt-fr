'use client';

import { RoleGate } from '@/components/role-gate';
import { PrintOrdersPage } from '@/features/print-orders/print-orders-page';

export default function Page() {
  return (
    <RoleGate path="/print-orders">
      <PrintOrdersPage />
    </RoleGate>
  );
}
