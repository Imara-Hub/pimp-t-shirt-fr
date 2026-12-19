'use client';

import { AuthGate } from '@/components/auth-gate';
import { AuthLayout } from '@/components/auth-layout';
import { RecoverForm } from '@/features/auth/recover-form';
import { SetupGate } from '@/features/auth/setup-gate';
import { useAuth } from '@/lib/auth/auth-context';

export default function RecoverPage() {
  const { signIn } = useAuth();
  return (
    <AuthGate when="signed-out" redirectTo="/">
      <SetupGate when="set-up" redirectTo="/signup">
        <AuthLayout>
          <RecoverForm onSuccess={signIn} />
        </AuthLayout>
      </SetupGate>
    </AuthGate>
  );
}
