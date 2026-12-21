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
import { ChevronDown, Download, KeyRound, LockKeyhole, LogOut, Menu as MenuIcon, Settings, ShieldCheck } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { MeDocument } from '@/features/auth/documents';
import { LockScreen } from '@/features/auth/lock-screen';
import { NewRecoveryCodeDialog } from '@/features/auth/new-recovery-code-dialog';
import { RecoveryCodeReminder } from '@/features/auth/recovery-code';
import { useStartShift } from '@/features/shifts/use-start-shift';
import type { MeQuery } from '@/gql/graphql';
import { useAuth } from '@/lib/auth/auth-context';
import { useIdleLock } from '@/lib/auth/idle-lock';
import { LOCALES, useLanguage, useT } from '@/lib/i18n/i18n';
import { InstallGuideDialog } from '@/features/install/install-guide-dialog';
import { useInstallAction } from '@/features/install/use-install-action';
import { findPage } from '@/lib/navigation';
import { plusSafe, safe, sidePadding } from '@/lib/safe-area';
import { formatPhone } from '@/lib/phone';
import { SHOP_TIME_ZONE } from '@/lib/time';
import { ColorModeButton } from './color-mode-button';
import { LanguageSwitch } from './language-switch';
import { Logo } from './logo';
import { Reminder } from './reminder';
import { LowStockBell } from './low-stock-bell';
import { NavLinks } from './nav-links';
import { Tip } from './tip';

/** 16rem, plus the notch's room when a phone or tablet is turned with it on the left. */
const SIDEBAR_WIDTH = plusSafe('16rem', 'left');

type Me = MeQuery['me'];


/**
 * White (or, in dark mode, near-black) sidebar with the shop's name on top and the menu under it on large screens; a white top bar everywhere with
 * the language, the stock alerts and who is logged in, and a menu drawer on phones.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { signOut } = useAuth();
  const { data } = useQuery(MeDocument);
  const [menuOpen, setMenuOpen] = useState(false);
  const [makingCode, setMakingCode] = useState(false);
  const install = useInstallAction();
  const me = data?.me;
  const isOwner = me?.role === 'OWNER';
  const t = useT();
  const screen = useIdleLock(me !== undefined);
  const pathname = usePathname();
  const router = useRouter();
  useStartShift(me?.role);

  return (
    <Box minHeight="100dvh" background="canvas">
      <Flex
        as="aside"
        display={{ base: 'none', lg: 'flex' }}
        position="fixed"
        insetY="0"
        left="0"
        width={SIDEBAR_WIDTH}
        paddingTop={safe('top')}
        paddingBottom={safe('bottom')}
        paddingLeft={safe('left')}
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
          paddingTop={safe('top')}
          background="bg"
          borderBottomWidth="1px"
          borderColor="border.muted"
        >
          <Flex
            height="16"
            alignItems="center"
            justifyContent="space-between"
            gap="3"
            {...sidePadding('0.75rem', '2rem')}
          >
            <HStack gap="2" minWidth="0">
              <Tip label={t('shell.openMenu')}>
                <IconButton variant="ghost" display={{ base: 'flex', lg: 'none' }} aria-label={t('shell.openMenu')} onClick={() => setMenuOpen(true)}>
                  <MenuIcon />
                </IconButton>
              </Tip>
              <Logo size="10" display={{ base: 'none', sm: 'block', lg: 'none' }} />
              {/* From laptops up the page's own heading names it, as the sidebar shows the shop. */}
              <Box display={{ base: 'block', lg: 'none' }} minWidth="0">
                <PageTitle />
              </Box>
            </HStack>
            {me && (
              <HStack gap="2">
                <Box display={{ base: 'none', sm: 'block' }}>
                  <LanguageSwitch />
                </Box>
                <ColorModeButton />
                <LowStockBell />
                <UserMenu
                  me={me}
                  onLock={screen.lock}
                  onSettings={() => router.push('/settings')}
                  onInstall={install.install}
                  onRecoveryCode={isOwner ? () => setMakingCode(true) : undefined}
                  onSignOut={signOut}
                />
              </HStack>
            )}
          </Flex>
        </Box>
        <Container
          as="main"
          maxWidth="7xl"
          {...sidePadding('1rem', '2rem')}
          paddingTop={{ base: '6', md: '8' }}
          paddingBottom={{ base: plusSafe('1.5rem', 'bottom'), md: plusSafe('2rem', 'bottom') }}
        >
          {me?.mustChangePin && pathname !== '/settings' && (
            <Reminder
              icon={<ShieldCheck />}
              title={t('pin.reminderTitle')}
              hint={t('pin.reminderHint')}
              actionLabel={t('pin.reminderAction')}
              onAction={() => router.push('/settings')}
            />
          )}
          {isOwner && !me.hasRecoveryCode && <RecoveryCodeReminder onMake={() => setMakingCode(true)} />}
          {children}
        </Container>
      </Box>

      <Drawer.Root open={menuOpen} onOpenChange={(details) => setMenuOpen(details.open)} placement="start">
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content maxWidth="72" paddingTop={safe('top')} paddingBottom={safe('bottom')} paddingLeft={safe('left')}>
              <SidebarContent me={me} onSignOut={signOut} onNavigate={() => setMenuOpen(false)} />
              <Drawer.CloseTrigger asChild>
                <CloseButton size="sm" />
              </Drawer.CloseTrigger>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>

      {makingCode && <NewRecoveryCodeDialog onClose={() => setMakingCode(false)} />}
      {install.guide && <InstallGuideDialog how={install.guide} onClose={install.closeGuide} />}
      {me && screen.locked && <LockScreen me={me} onUnlocked={screen.unlock} onSwitchUser={signOut} />}
    </Box>
  );
}

/** The shop's name and logo in a band as tall as the top bar, the grouped menu, and Log out at the bottom. */
function SidebarContent({ me, onSignOut, onNavigate }: { me: Me | undefined; onSignOut: () => void; onNavigate?: () => void }) {
  const t = useT();
  return (
    <Flex direction="column" width="full" height="full">
      <HStack gap="3" height="16" flexShrink={0} paddingX="5" borderBottomWidth="1px" borderColor="border.muted">
        <Logo size="10" framed={false} />
        <Stack gap="0" minWidth="0">
          <Text fontWeight="black" fontSize="md" letterSpacing="tight" lineHeight="short" truncate>
            PIMP MY T-SHIRT
          </Text>
          <Text fontSize="xs" color="fg.muted" lineHeight="short" truncate>
            {t('shell.tagline')}
          </Text>
        </Stack>
      </HStack>
      <Box flex="1" overflowY="auto" paddingX="3" paddingY="5" css={{ scrollbarWidth: 'thin' }}>
        {me && <NavLinks role={me.role} onNavigate={onNavigate} />}
      </Box>
      {me && (
        <Box padding="3" borderTopWidth="1px" borderColor="border.muted">
          <HStack
            as="button"
            width="full"
            gap="3"
            paddingX="3"
            paddingY="2.5"
            borderRadius="lg"
            color="fg.muted"
            fontSize="sm"
            fontWeight="medium"
            cursor="pointer"
            _hover={{ background: 'red.subtle', color: 'fg.error' }}
            onClick={onSignOut}
          >
            <LogOut size={18} />
            <Text>{t('shell.logOut')}</Text>
          </HStack>
        </Box>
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

/** Avatar button that opens the user's details, Lock screen, an Owner's recovery code and Log out. */
function UserMenu({
  me,
  onLock,
  onSettings,
  onInstall,
  onRecoveryCode,
  onSignOut,
}: {
  me: Me;
  onLock: () => void;
  onSettings: () => void;
  /** Not shown once the app runs installed. */
  onInstall: (() => void) | undefined;
  /** Owners only. */
  onRecoveryCode: (() => void) | undefined;
  onSignOut: () => void;
}) {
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
          borderRadius="lg"
          background="bg"
          cursor="pointer"
          _hover={{ background: 'bg.muted' }}
          _expanded={{ background: 'bg.muted' }}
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
                {me.phone && (
                  <Text fontSize="sm" color="fg.muted">
                    {formatPhone(me.phone)}
                  </Text>
                )}
                <Badge size="sm" variant="subtle" colorPalette="brand" alignSelf="flex-start">
                  {t(`role.${me.role}`)}
                </Badge>
              </Stack>
            </HStack>
            <Box display={{ base: 'block', sm: 'none' }} paddingX="2" paddingBottom="2">
              <LanguageSwitch />
            </Box>
            {onInstall && (
              <Menu.Item value="install" borderRadius="lg" paddingY="2.5" cursor="pointer" onClick={onInstall}>
                <Download size={16} />
                {t('shell.installApp')}
              </Menu.Item>
            )}
            <Menu.Item value="settings" borderRadius="lg" paddingY="2.5" cursor="pointer" onClick={onSettings}>
              <Settings size={16} />
              {t('nav.settings')}
            </Menu.Item>
            <Menu.Item value="lock" borderRadius="lg" paddingY="2.5" cursor="pointer" onClick={onLock}>
              <LockKeyhole size={16} />
              {t('lock.now')}
            </Menu.Item>
            {onRecoveryCode && (
              <Menu.Item value="recovery" borderRadius="lg" paddingY="2.5" cursor="pointer" onClick={onRecoveryCode}>
                <KeyRound size={16} />
                {t('recovery.newTitle')}
              </Menu.Item>
            )}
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
