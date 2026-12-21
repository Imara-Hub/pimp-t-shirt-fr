'use client';

import { RoleGate } from '@/components/role-gate';
import { SettingsPage } from '@/features/settings/settings-page';

export default function Page() {
  return (
    <RoleGate path="/settings">
      <SettingsPage />
    </RoleGate>
  );
}
