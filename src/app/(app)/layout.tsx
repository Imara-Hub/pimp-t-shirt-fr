import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { AuthGate } from '@/components/auth-gate';

/** Every page in this group needs a login. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate when="signed-in" redirectTo="/login">
      <AppShell>{children}</AppShell>
    </AuthGate>
  );
}
