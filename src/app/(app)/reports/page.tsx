'use client';

import { RoleGate } from '@/components/role-gate';
import { ReportsPage } from '@/features/reports/reports-page';

export default function Page() {
  return (
    <RoleGate path="/reports">
      <ReportsPage />
    </RoleGate>
  );
}
