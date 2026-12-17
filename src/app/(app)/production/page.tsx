'use client';

import { RoleGate } from '@/components/role-gate';
import { ProductionPage } from '@/features/production/production-page';

export default function Page() {
  return (
    <RoleGate path="/production">
      <ProductionPage />
    </RoleGate>
  );
}
