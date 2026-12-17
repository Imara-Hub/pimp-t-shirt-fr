'use client';

import { RoleGate } from '@/components/role-gate';
import { PricingPage } from '@/features/catalogue/pricing-page';

export default function Page() {
  return (
    <RoleGate path="/pricing">
      <PricingPage />
    </RoleGate>
  );
}
