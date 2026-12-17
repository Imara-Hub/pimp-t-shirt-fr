'use client';

import { RoleGate } from '@/components/role-gate';
import { AuditPage } from '@/features/audit/audit-page';

export default function Page() {
  return (
    <RoleGate path="/audit">
      <AuditPage />
    </RoleGate>
  );
}
