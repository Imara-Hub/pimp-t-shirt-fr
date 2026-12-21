'use client';

import { ApolloProvider } from '@apollo/client/react';
import { ChakraProvider } from '@chakra-ui/react';
import { useMemo, type ReactNode } from 'react';
import { AppUpdater } from '@/components/app-updater';
import { NetworkStatus } from '@/components/network-status';
import { Toaster } from '@/components/toaster';
import { createApolloClient } from '@/lib/apollo/client';
import { system } from '@/theme/system';
import { EmotionRegistry } from './emotion-registry';
import { AuthProvider, useAuth } from '@/lib/auth/auth-context';
import { clearSession } from '@/lib/auth/session';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <EmotionRegistry>
      <ChakraProvider value={system}>
        <AuthProvider>
          <GraphQLProvider>{children}</GraphQLProvider>
        </AuthProvider>
        <NetworkStatus />
        <Toaster />
        <AppUpdater />
      </ChakraProvider>
    </EmotionRegistry>
  );
}

function GraphQLProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.userId ?? null;
  // A fresh cache for each person who logs in; unlocking the screen as the same person keeps it. When the server says
  // the login has ended, the app only forgets it: there is nothing left to log out of.
  const client = useMemo(() => createApolloClient({ userId, onUnauthenticated: clearSession }), [userId]);
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
