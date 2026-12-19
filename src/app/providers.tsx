'use client';

import { ApolloProvider } from '@apollo/client/react';
import { ChakraProvider } from '@chakra-ui/react';
import { useMemo, type ReactNode } from 'react';
import { AppUpdater } from '@/components/app-updater';
import { NetworkStatus } from '@/components/network-status';
import { Toaster } from '@/components/toaster';
import { createApolloClient } from '@/lib/apollo/client';
import { system } from '@/theme/system';
import { AuthProvider, useAuth } from '@/lib/auth/auth-context';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ChakraProvider value={system}>
      <AuthProvider>
        <GraphQLProvider>{children}</GraphQLProvider>
      </AuthProvider>
      <NetworkStatus />
      <Toaster />
      <AppUpdater />
    </ChakraProvider>
  );
}

function GraphQLProvider({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth();
  const token = session?.token ?? null;
  const client = useMemo(() => createApolloClient({ token, onUnauthenticated: signOut }), [token, signOut]);
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
