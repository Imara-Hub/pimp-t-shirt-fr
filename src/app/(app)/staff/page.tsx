'use client';

import { RoleGate } from '@/components/role-gate';
import { StaffPage } from '@/features/staff/staff-page';

export default function Page() {
  return (
    <RoleGate path="/staff">
      <StaffPage />
    </RoleGate>
  );
}
