'use client';

import { RoleGate } from '@/components/role-gate';
import { SellPage } from '@/features/sales/sell-page';

export default function Page() {
  return (
    <RoleGate path="/sell">
      <SellPage />
    </RoleGate>
  );
}
