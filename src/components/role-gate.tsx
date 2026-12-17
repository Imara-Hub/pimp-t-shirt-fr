'use client';

import { useQuery } from '@apollo/client/react';
import { Center, Spinner } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { MeDocument } from '@/features/auth/documents';
import { canOpen, type AppPath } from '@/lib/access';

/** Shows the page only to roles allowed to open `path`; everyone else goes home. */
export function RoleGate({ path, children }: { path: AppPath; children: ReactNode }) {
  const { data } = useQuery(MeDocument);
  const router = useRouter();
  const allowed = data ? canOpen(data.me.role, path) : undefined;

  useEffect(() => {
    if (allowed === false) router.replace('/');
  }, [allowed, router]);

  return allowed ? (
    children
  ) : (
    <Center paddingY="16">
      <Spinner size="lg" />
    </Center>
  );
}
