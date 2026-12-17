'use client';

import { AuthGate } from '@/components/auth-gate';
import { AuthLayout } from '@/components/auth-layout';
import { LoginForm } from '@/features/auth/login-form';
import { SetupGate } from '@/features/auth/setup-gate';
import { useAuth } from '@/lib/auth/auth-context';

export default function LoginPage() {
  const { signIn } = useAuth();
  return (
    <AuthGate when="signed-out" redirectTo="/">
      <SetupGate when="set-up" redirectTo="/signup">
        <AuthLayout>
          <LoginForm onSuccess={signIn} />
        </AuthLayout>
      </SetupGate>
    </AuthGate>
  );
}
