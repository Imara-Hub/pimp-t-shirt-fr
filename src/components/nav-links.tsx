'use client';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/gql/graphql';
import { isActive, navGroupsFor } from '@/lib/navigation';

/** The menu, grouped: only the pages this role may open. Used in the sidebar and the phone drawer. */
export function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <Stack as="nav" aria-label="Main" gap="5">
      {navGroupsFor(role).map((group) => (
        <Stack key={group.label} gap="1">
          <Text paddingX="3" marginBottom="1" fontSize="2xs" fontWeight="bold" letterSpacing="0.14em" textTransform="uppercase" color="fg.subtle">
            {group.label}
          </Text>
          {group.items.map(({ path, label, icon: Icon }) => {
            const active = isActive(path, pathname);
            return (
              <NextLink key={path} href={path} onClick={onNavigate} aria-current={active ? 'page' : undefined}>
                <Flex
                  position="relative"
                  alignItems="center"
                  gap="3"
                  paddingX="3"
                  paddingY="2.5"
                  borderRadius="xl"
                  color={active ? 'brand.fg' : 'fg.muted'}
                  background={active ? 'brand.subtle' : 'transparent'}
                  fontWeight={active ? 'semibold' : 'medium'}
                  _hover={{ background: active ? 'brand.subtle' : 'bg.muted', color: active ? 'brand.fg' : 'fg' }}
                  transition="background 0.15s, color 0.15s"
                >
                  {active && (
                    <Box position="absolute" left="0" top="2" bottom="2" width="3px" borderRadius="full" background="brand.solid" />
                  )}
                  <Box as="span" flexShrink={0} color={active ? 'brand.solid' : 'inherit'}>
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
