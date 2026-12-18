'use client';

import { Box, Flex, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import type { Role } from '@/gql/graphql';
import { useT } from '@/lib/i18n/i18n';
import { isActive, navGroupsFor } from '@/lib/navigation';

/** The menu, in groups a little apart: only the pages this role may open. Used in the sidebar and the phone drawer. */
export function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useT();
  return (
    <Stack as="nav" aria-label={t('nav.main')} gap="5">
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
                  paddingY="2.5"
                  borderRadius="lg"
                  color={active ? 'brand.fg' : 'fg.muted'}
                  background={active ? 'brand.subtle' : 'transparent'}
                  fontWeight={active ? 'semibold' : 'medium'}
                  _hover={active ? {} : { background: 'bg.muted', color: 'fg' }}
                  transition="background 0.15s, color 0.15s"
                >
                  <Box as="span" flexShrink={0}>
                    <Icon size={18} />
                  </Box>
                  <Text fontSize="sm">{t(label)}</Text>
                </Flex>
              </NextLink>
            );
          })}
        </Stack>
      ))}
    </Stack>
  );
}
