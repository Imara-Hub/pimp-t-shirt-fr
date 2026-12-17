'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { FullPageSpinner } from './full-page-spinner';

interface AuthGateProps {
  /** Whether the page is for logged-in users or for logged-out ones. */
  when: 'signed-in' | 'signed-out';
  /** Where to send everyone else. */
  redirectTo: string;
  children: ReactNode;
}

export function AuthGate({ when, redirectTo, children }: AuthGateProps) {
  const { session, ready } = useAuth();
  const router = useRouter();
  const allowed = ready && (when === 'signed-in') === (session !== null);

  useEffect(() => {
    if (ready && !allowed) router.replace(redirectTo);
  }, [ready, allowed, redirectTo, router]);

  return allowed ? children : <FullPageSpinner />;
}
