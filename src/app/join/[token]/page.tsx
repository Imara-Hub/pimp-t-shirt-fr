'use client';

import { useParams, useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';
import { JoinForm } from '@/features/auth/join-form';
import { useAuth } from '@/lib/auth/auth-context';
import type { Session } from '@/lib/auth/session';

/** Opened from a link the Owner sent. Works whoever is logged in on this device: using it logs in its own person. */
export default function JoinPage() {
  const { token } = useParams<{ token: string }>();
  const { signIn } = useAuth();
  const router = useRouter();

  function joined(session: Session) {
    signIn(session);
    router.replace('/');
  }

  return (
    <AuthLayout>
      <JoinForm token={token} onSuccess={joined} />
    </AuthLayout>
  );
}
