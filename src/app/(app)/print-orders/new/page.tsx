'use client';

import { RoleGate } from '@/components/role-gate';
import { NewPrintOrderPage } from '@/features/print-orders/new-print-order-page';

export default function Page() {
  return (
    <RoleGate path="/print-orders/new">
      <NewPrintOrderPage />
    </RoleGate>
  );
}
