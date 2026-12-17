'use client';

import { useQuery } from '@apollo/client/react';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { SetupStatusDocument } from './documents';

interface SetupGateProps {
  /** The page is for a shop that still needs setup (sign-up) or one that is set up (login). */
  when: 'needs-setup' | 'set-up';
  /** Where to send everyone else. */
  redirectTo: string;
  children: ReactNode;
}

/**
 * Sends people to sign-up while the shop has no accounts, and away from it afterwards.
 * If the server cannot be reached, the page shows anyway and its form reports the problem.
 */
export function SetupGate({ when, redirectTo, children }: SetupGateProps) {
  const { data, error } = useQuery(SetupStatusDocument, { fetchPolicy: 'network-only' });
  const router = useRouter();
  const needsSetup = data?.setupStatus.needsSetup;
  const wrongPage = needsSetup !== undefined && needsSetup !== (when === 'needs-setup');

  useEffect(() => {
    if (wrongPage) router.replace(redirectTo);
  }, [wrongPage, redirectTo, router]);

  if (error) return children;
  return needsSetup === undefined || wrongPage ? <FullPageSpinner /> : children;
}
