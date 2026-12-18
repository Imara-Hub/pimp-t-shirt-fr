'use client';

import { useQuery } from '@apollo/client/react';
import {
  Avatar,
  Badge,
  Box,
  CloseButton,
  Container,
  Drawer,
  Flex,
  HStack,
  IconButton,
  Menu,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react';
import { ChevronDown, LogOut, Menu as MenuIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { MeDocument } from '@/features/auth/documents';
import { useStartShift } from '@/features/shifts/use-start-shift';
import type { MeQuery } from '@/gql/graphql';
import { useAuth } from '@/lib/auth/auth-context';
import { LOCALES, useLanguage, useT } from '@/lib/i18n/i18n';
import { findPage } from '@/lib/navigation';
import { formatPhone } from '@/lib/phone';
import { SHOP_TIME_ZONE } from '@/lib/time';
import { LanguageSwitch } from './language-switch';
import { Logo } from './logo';
import { LowStockBell } from './low-stock-bell';
import { NavLinks } from './nav-links';

const SIDEBAR_WIDTH = '64';

type Me = MeQuery['me'];


/** Light sidebar with the grouped menu on large screens; a glass top bar everywhere, with a menu drawer on phones. */
export function AppShell({ children }: { children: ReactNode }) {
  const { signOut } = useAuth();
  const { data } = useQuery(MeDocument);
  const [menuOpen, setMenuOpen] = useState(false);
  const me = data?.me;
  const t = useT();
  useStartShift(me?.role);

  return (
    <Box minHeight="100dvh" background="#f5f7fc">
      <Flex
        as="aside"
        display={{ base: 'none', lg: 'flex' }}
        position="fixed"
        insetY="0"
        left="0"
        width={SIDEBAR_WIDTH}
        background="bg"
        borderRightWidth="1px"
        borderColor="border.muted"
      >
        <SidebarContent me={me} onSignOut={signOut} />
      </Flex>

      <Box paddingLeft={{ base: '0', lg: SIDEBAR_WIDTH }}>
        <Box
          as="header"
          position="sticky"
          top="0"
          zIndex="sticky"
          background="rgba(255, 255, 255, 0.85)"
          backdropFilter="blur(16px) saturate(180%)"
          borderBottomWidth="1px"
          borderColor="border.muted"
          boxShadow="0 1px 12px -6px rgba(15, 23, 42, 0.12)"
        >
          <Flex height="16" alignItems="center" justifyContent="space-between" gap="3" paddingX={{ base: '3', md: '8' }}>
            <HStack gap="2" minWidth="0">
              <IconButton variant="ghost" display={{ base: 'flex', lg: 'none' }} aria-label={t('shell.openMenu')} onClick={() => setMenuOpen(true)}>
                <MenuIcon />
              </IconButton>
              <Logo size="10" display={{ base: 'none', sm: 'block', lg: 'none' }} />
              <PageTitle />
            </HStack>
            {me && (
              <HStack gap="2">
                <Box display={{ base: 'none', sm: 'block' }}>
                  <LanguageSwitch />
                </Box>
                <LowStockBell />
                <UserMenu me={me} onSignOut={signOut} />
              </HStack>
            )}
          </Flex>
        </Box>
        <Container as="main" maxWidth="6xl" paddingX={{ base: '4', md: '8' }} paddingY={{ base: '6', md: '8' }}>
          {children}
        </Container>
      </Box>

      <Drawer.Root open={menuOpen} onOpenChange={(details) => setMenuOpen(details.open)} placement="start">
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content maxWidth="72">
              <SidebarContent me={me} onSignOut={signOut} onNavigate={() => setMenuOpen(false)} />
              <Drawer.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Drawer.CloseTrigger>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </Box>
  );
}

/** Logo, the grouped menu, and who is logged in at the bottom. */
function SidebarContent({ me, onSignOut, onNavigate }: { me: Me | undefined; onSignOut: () => void; onNavigate?: () => void }) {
  const t = useT();
  return (
    <Flex direction="column" width="full" height="full" paddingX="3" paddingY="5" gap="5">
      <Flex justifyContent="center">
        <Logo size="24" framed={false} />
      </Flex>
      <Box flex="1" overflowY="auto" css={{ scrollbarWidth: 'thin' }}>
        {me && <NavLinks role={me.role} onNavigate={onNavigate} />}
      </Box>
      {me && (
        <HStack gap="3" padding="3" borderRadius="xl" background="bg.muted">
          <Avatar.Root size="sm" colorPalette="brand">
            <Avatar.Fallback name={me.name} />
          </Avatar.Root>
          <Stack gap="0" flex="1" minWidth="0">
            <Text fontSize="sm" fontWeight="semibold" truncate>
              {me.name}
            </Text>
            <Text fontSize="xs" color="fg.muted">
              {t(`role.${me.role}`)}
            </Text>
          </Stack>
          <IconButton variant="ghost" size="sm" color="fg.muted" aria-label={t('shell.logOut')} onClick={onSignOut}>
            <LogOut />
          </IconButton>
        </HStack>
      )}
    </Flex>
  );
}

/** The page you are on, with its menu icon, and today's date (the date from tablets up). */
function PageTitle() {
  const page = findPage(usePathname());
  const t = useT();
  const language = useLanguage();
  if (!page) return null;
  const today = new Intl.DateTimeFormat(LOCALES[language], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: SHOP_TIME_ZONE,
  }).format(new Date());
  const Icon = page.icon;
  return (
    <HStack gap="3" minWidth="0" data-testid="page-title">
      <Flex
        width="9"
        height="9"
        flexShrink={0}
        alignItems="center"
        justifyContent="center"
        borderRadius="lg"
        background="brand.subtle"
        color="brand.solid"
        display={{ base: 'none', lg: 'flex' }}
      >
        <Icon size={18} />
      </Flex>
      <Stack gap="0" minWidth="0">
        <Text fontWeight="bold" fontSize={{ base: 'md', lg: 'lg' }} lineHeight="short" truncate>
          {t(page.label)}
        </Text>
        <Text fontSize="xs" color="fg.subtle" lineHeight="short" display={{ base: 'none', md: 'block' }}>
          {today}
        </Text>
      </Stack>
    </HStack>
  );
}

/** Avatar button that opens the user's details and Log out. */
function UserMenu({ me, onSignOut }: { me: Me; onSignOut: () => void }) {
  const t = useT();
  return (
    <Menu.Root positioning={{ placement: 'bottom-end' }}>
      <Menu.Trigger asChild>
        <HStack
          as="button"
          aria-label={t('shell.accountMenu')}
          gap="3"
          paddingY="1"
          paddingStart="1"
          paddingEnd={{ base: '1', sm: '3' }}
          borderRadius="full"
          borderWidth="1px"
          borderColor="border.muted"
          background="bg"
          cursor="pointer"
          _hover={{ borderColor: 'border.emphasized' }}
          _expanded={{ borderColor: 'brand.solid', boxShadow: '0 0 0 3px var(--chakra-colors-brand-muted)' }}
          css={{ '&[data-state=open] .menu-chevron': { transform: 'rotate(180deg)' } }}
        >
          <Avatar.Root size="sm" colorPalette="brand">
            <Avatar.Fallback name={me.name} />
          </Avatar.Root>
          <Stack gap="0" textAlign="start" display={{ base: 'none', sm: 'flex' }}>
            <Text fontSize="sm" fontWeight="semibold" lineHeight="short">
              {me.name}
            </Text>
            <Text fontSize="xs" color="fg.muted" lineHeight="short">
              {t(`role.${me.role}`)}
            </Text>
          </Stack>
          <Box as="span" className="menu-chevron" color="fg.subtle" display={{ base: 'none', sm: 'block' }} transition="transform 0.15s">
            <ChevronDown size={16} />
          </Box>
        </HStack>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content minWidth="64" borderRadius="xl" padding="1.5" boxShadow="lg" borderWidth="1px" borderColor="border.muted">
            <HStack gap="3" padding="2.5">
              <Avatar.Root size="md" colorPalette="brand">
                <Avatar.Fallback name={me.name} />
              </Avatar.Root>
              <Stack gap="0.5" minWidth="0">
                <Text fontWeight="semibold" truncate>
                  {me.name}
                </Text>
                <Text fontSize="sm" color="fg.muted">
                  {formatPhone(me.phone)}
                </Text>
                <Badge size="sm" variant="subtle" colorPalette="brand" alignSelf="flex-start">
                  {t(`role.${me.role}`)}
                </Badge>
              </Stack>
            </HStack>
            <Box display={{ base: 'block', sm: 'none' }} paddingX="2" paddingBottom="2">
              <LanguageSwitch />
            </Box>
            <Menu.Separator />
            <Menu.Item
              value="logout"
              color="fg.error"
              borderRadius="lg"
              paddingY="2.5"
              cursor="pointer"
              _highlighted={{ background: 'red.subtle' }}
              onClick={onSignOut}
            >
              <LogOut size={16} />
              {t('shell.logOut')}
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}
