'use client';

import { AuthGate } from '@/components/auth-gate';
import { AuthLayout } from '@/components/auth-layout';
import { SetupGate } from '@/features/auth/setup-gate';
import { SignupForm } from '@/features/auth/signup-form';
import { useAuth } from '@/lib/auth/auth-context';

export default function SignupPage() {
  const { signIn } = useAuth();
  return (
    <AuthGate when="signed-out" redirectTo="/">
      <SetupGate when="needs-setup" redirectTo="/login">
        <AuthLayout>
          <SignupForm onSuccess={signIn} />
        </AuthLayout>
      </SetupGate>
    </AuthGate>
  );
}
