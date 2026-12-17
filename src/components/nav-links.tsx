'use client';

import { Box, Flex, Separator, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/gql/graphql';
import { isActive, navGroupsFor } from '@/lib/navigation';

/** The menu, in groups split by a thin line: only the pages this role may open. Used in the sidebar and the phone drawer. */
export function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <Stack as="nav" aria-label="Main" gap="3" separator={<Separator borderColor="border.muted" marginX="3" />}>
      {navGroupsFor(role).map((group) => (
        <Stack key={group.label} gap="1">
          {group.items.map(({ path, label, icon: Icon }) => {
            const active = isActive(path, pathname);
            return (
              <NextLink key={path} href={path} onClick={onNavigate} aria-current={active ? 'page' : undefined}>
                <Flex
                  alignItems="center"
                  gap="3"
                  paddingX="3"
                  paddingY="2"
                  borderRadius="xl"
                  color={active ? 'white' : 'fg.muted'}
                  background={active ? 'brand.solid' : 'transparent'}
                  boxShadow={active ? '0 6px 14px -6px rgba(37, 99, 235, 0.55)' : 'none'}
                  fontWeight={active ? 'semibold' : 'medium'}
                  _hover={active ? {} : { background: 'brand.subtle', color: 'brand.fg' }}
                  transition="background 0.15s, color 0.15s"
                >
                  <Box as="span" flexShrink={0}>
                    <Icon size={18} />
                  </Box>
                  <Text fontSize="sm">{label}</Text>
                </Flex>
              </NextLink>
            );
          })}
        </Stack>
      ))}
    </Stack>
  );
}
