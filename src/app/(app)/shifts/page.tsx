'use client';

import { RoleGate } from '@/components/role-gate';
import { ShiftsPage } from '@/features/shifts/shifts-page';

export default function Page() {
  return (
    <RoleGate path="/shifts">
      <ShiftsPage />
    </RoleGate>
  );
}
