'use client';

import { useMutation } from '@apollo/client/react';
import { Avatar, Badge, Box, Button, Dialog, Flex, Heading, HStack, Portal, Stack, Text } from '@chakra-ui/react';
import { LockKeyhole, Unlock, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PinField, PinLengthToggle } from '@/components/form/fields';
import { Logo } from '@/components/logo';
import type { MeQuery } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { useAuth } from '@/lib/auth/auth-context';
import { LOCK_AFTER_MS } from '@/lib/auth/idle-lock';
import { readGraphQLError } from '@/lib/graphql/errors';
import { LOCALES, useLanguage, useT } from '@/lib/i18n/i18n';
import { plusSafe, safePadding } from '@/lib/safe-area';
import { SHOP_TIME_ZONE } from '@/lib/time';
import { pinEntrySchema, type PinLength } from '@/lib/validation/auth';
import { LoginDocument } from './documents';

type Me = MeQuery['me'];

/** Soft blue, violet and cyan light behind the glass, darker at night. */
const SCENE = {
  background: [
    'radial-gradient(circle at 12% 18%, rgba(37, 99, 235, 0.38), transparent 42%)',
    'radial-gradient(circle at 88% 12%, rgba(139, 92, 246, 0.32), transparent 40%)',
    'radial-gradient(circle at 78% 88%, rgba(6, 182, 212, 0.32), transparent 45%)',
    'radial-gradient(circle at 20% 90%, rgba(236, 72, 153, 0.18), transparent 40%)',
    '#eef1fb',
  ].join(', '),
  _dark: {
    background: [
      'radial-gradient(circle at 12% 18%, rgba(37, 99, 235, 0.35), transparent 42%)',
      'radial-gradient(circle at 88% 12%, rgba(139, 92, 246, 0.28), transparent 40%)',
      'radial-gradient(circle at 78% 88%, rgba(6, 182, 212, 0.22), transparent 45%)',
      '#06070d',
    ].join(', '),
  },
};

/**
 * Frosted glass: see-through and blurred where the browser can blur, solid where it can't, and solid for people who
 * asked their device for less transparency. The type boxes inside turn see-through white so they stand out.
 */
const GLASS = {
  background: 'rgba(255, 255, 255, 0.58)',
  backdropFilter: 'blur(24px) saturate(170%)',
  border: '1px solid rgba(255, 255, 255, 0.75)',
  boxShadow: '0 30px 80px -20px rgba(30, 41, 120, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
  '--chakra-colors-bg-muted': 'rgba(255, 255, 255, 0.75)',
  _dark: {
    background: 'rgba(20, 22, 32, 0.55)',
    border: '1px solid rgba(255, 255, 255, 0.12)',
    boxShadow: '0 30px 80px -20px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
    '--chakra-colors-bg-muted': 'rgba(255, 255, 255, 0.08)',
  },
  '@supports not (backdrop-filter: blur(1px))': { background: 'var(--chakra-colors-bg)' },
  '@media (prefers-reduced-transparency: reduce)': { background: 'var(--chakra-colors-bg)', backdropFilter: 'none' },
};

/** The shop's time now, kept current while the screen stays locked. */
function useClock() {
  const language = useLanguage();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALES[language], { ...options, timeZone: SHOP_TIME_ZONE }).format(now);
  return {
    time: format({ hour: '2-digit', minute: '2-digit', hour12: false }),
    date: format({ weekday: 'long', day: 'numeric', month: 'long' }),
  };
}

/**
 * Covers the whole app when it was left alone or locked by hand: only the person logged in can carry on, with their
 * PIN (checked by the server, wrong ones counting towards the lock as at login). Anyone else switches user, which
 * logs the first person out. What was on screen, such as a sale being built, is kept underneath.
 */
export function LockScreen({ me, onUnlocked, onSwitchUser }: { me: Me; onUnlocked: () => void; onSwitchUser: () => void }) {
  const { signIn } = useAuth();
  const [pinLength, setPinLength] = useState<PinLength>(isManager(me.role) ? 6 : 4);
  const [pin, setPin] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [login, { loading }] = useMutation(LoginDocument);
  const clock = useClock();
  const t = useT();

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = pinEntrySchema.safeParse({ pin, pinLength });
    if (!parsed.success) return setProblem(parsed.error.issues[0]?.message ?? null);
    setProblem(null);
    try {
      const { data } = await login({ variables: { input: { userId: me.id, pin: parsed.data.pin } } });
      if (!data) return;
      signIn({ userId: data.login.user.id, expiresAt: data.login.expiresAt });
      onUnlocked();
    } catch (failure) {
      setProblem(readGraphQLError(failure).message);
      setPin('');
    }
  }

  return (
    <Dialog.Root open role="alertdialog" placement="center" closeOnEscape={false} closeOnInteractOutside={false} size="full">
      <Portal>
        <Dialog.Backdrop css={SCENE} />
        <Dialog.Positioner>
          <Dialog.Content
            css={SCENE}
            boxShadow="none"
            {...safePadding('1.5rem', '1rem')}
            overflowY="auto"
            data-testid="lock-screen"
          >
            <Box position="absolute" top={plusSafe('1rem', 'top')} left={plusSafe('1rem', 'left')}>
              <Logo size="10" />
            </Box>
            {/* Auto margins centre it, and still let a short screen scroll to the top instead of cutting it off. */}
            <Stack gap="5" alignItems="center" width="full" marginY="auto" paddingTop={{ base: '14', sm: '0' }}>
              <Stack gap="0" alignItems="center" textAlign="center">
                <Text fontSize={{ base: '4xl', sm: '5xl' }} fontWeight="bold" letterSpacing="tight" lineHeight="1" fontVariantNumeric="tabular-nums">
                  {clock.time}
                </Text>
                <Text color="fg.muted" fontWeight="medium" marginTop="2">
                  {clock.date}
                </Text>
              </Stack>

              <Box css={GLASS} width="full" maxWidth="26rem" borderRadius="3xl" padding={{ base: '6', sm: '7' }}>
                <form onSubmit={unlock} noValidate>
                  <Stack gap="5">
                    <Stack gap="2.5" alignItems="center" textAlign="center">
                      <Box position="relative">
                        <Avatar.Root size="xl" colorPalette="brand" variant="solid" boxShadow="0 10px 30px -8px rgba(37, 99, 235, 0.6)">
                          <Avatar.Fallback name={me.name} />
                        </Avatar.Root>
                        <Flex
                          position="absolute"
                          bottom="-1.5"
                          right="-2.5"
                          boxSize="6"
                          alignItems="center"
                          justifyContent="center"
                          borderRadius="full"
                          background="bg"
                          color="brand.solid"
                          boxShadow="sm"
                        >
                          <LockKeyhole size={12} aria-hidden />
                        </Flex>
                      </Box>
                      <Stack gap="1" alignItems="center">
                        <Text fontSize="xl" fontWeight="bold" lineHeight="short">
                          {me.name}
                        </Text>
                        <HStack gap="2">
                          <Badge variant="subtle" colorPalette="brand" borderRadius="full" paddingX="2.5">
                            {t(`role.${me.role}`)}
                          </Badge>
                          <Dialog.Title asChild>
                            <Heading as="h2" fontSize="sm" fontWeight="medium" color="fg.muted" display="flex" alignItems="center" gap="1">
                              <LockKeyhole size={13} aria-hidden />
                              {t('lock.title')}
                            </Heading>
                          </Dialog.Title>
                        </HStack>
                      </Stack>
                      <Dialog.Description asChild>
                        <Text color="fg.muted" fontSize="sm">
                          {t('lock.hint', { minutes: LOCK_AFTER_MS / 60_000 })}
                        </Text>
                      </Dialog.Description>
                    </Stack>
                    <ErrorAlert message={problem} />
                    <PinField
                      label={t('login.pin')}
                      action={
                        <PinLengthToggle
                          value={pinLength}
                          onChange={(length) => {
                            setPinLength(length);
                            setPin((current) => current.slice(0, length));
                          }}
                        />
                      }
                      length={pinLength}
                      value={pin}
                      onChange={setPin}
                    />
                    <Stack gap="2">
                      <Button
                        type="submit"
                        size="xl"
                        fontWeight="semibold"
                        borderRadius="xl"
                        boxShadow="0 12px 30px -10px rgba(37, 99, 235, 0.7)"
                        loading={loading}
                        loadingText={t('lock.unlocking')}
                      >
                        <Unlock />
                        {t('lock.unlock')}
                      </Button>
                      <Button variant="ghost" borderRadius="xl" onClick={onSwitchUser}>
                        <UserRound />
                        {t('lock.switchUser')}
                      </Button>
                    </Stack>
                  </Stack>
                </form>
              </Box>
            </Stack>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
