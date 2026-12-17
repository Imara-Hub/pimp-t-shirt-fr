'use client';

import { RoleGate } from '@/components/role-gate';
import { CustomersPage } from '@/features/customers/customers-page';

export default function Page() {
  return (
    <RoleGate path="/customers">
      <CustomersPage />
    </RoleGate>
  );
}
