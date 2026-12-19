import { SimpleGrid } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** The row of four figure tiles under a page's title: two a row on phones. */
export function StatRow({ children }: { children: ReactNode }) {
  return (
    <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: '3', md: '4' }} marginBottom="5">
      {children}
    </SimpleGrid>
  );
}
