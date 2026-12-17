'use client';

import { RoleGate } from '@/components/role-gate';
import { MyShiftPage } from '@/features/shifts/my-shift-page';

export default function Page() {
  return (
    <RoleGate path="/shift">
      <MyShiftPage />
    </RoleGate>
  );
}
