'use client';

import { useMutation } from '@apollo/client/react';
import { Button, Dialog, Heading, Portal, Stack, Text } from '@chakra-ui/react';
import { LockKeyhole, Unlock, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PinField, PinLengthToggle } from '@/components/form/fields';
import { Logo } from '@/components/logo';
import type { MeQuery } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { useAuth } from '@/lib/auth/auth-context';
import { LOCK_AFTER_MS } from '@/lib/auth/idle-lock';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';
import { loginSchema, type PinLength } from '@/lib/validation/auth';
import { LoginDocument } from './documents';

type Me = MeQuery['me'];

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
  const t = useT();

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginSchema.safeParse({ phone: me.phone, pin, pinLength });
    if (!parsed.success) return setProblem(parsed.error.issues[0]?.message ?? null);
    setProblem(null);
    try {
      const { data } = await login({ variables: { input: { phone: parsed.data.phone, pin: parsed.data.pin } } });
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
        <Dialog.Backdrop background="canvas" />
        <Dialog.Positioner>
          <Dialog.Content background="canvas" boxShadow="none" alignItems="center" justifyContent="center" padding="6" data-testid="lock-screen">
            <form onSubmit={unlock} noValidate style={{ width: '100%', maxWidth: '24rem' }}>
              <Stack gap="6">
                <Stack gap="3" alignItems="center" textAlign="center">
                  <Logo size="14" />
                  <Dialog.Title asChild>
                    <Heading size="2xl" fontWeight="bold" letterSpacing="tight" display="flex" alignItems="center" gap="2">
                      <LockKeyhole size={22} aria-hidden />
                      {t('lock.title')}
                    </Heading>
                  </Dialog.Title>
                  <Dialog.Description asChild>
                    <Text color="fg.muted">{t('lock.hint', { name: me.name, minutes: LOCK_AFTER_MS / 60_000 })}</Text>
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
                  <Button type="submit" size="xl" fontWeight="semibold" loading={loading} loadingText={t('lock.unlocking')}>
                    <Unlock />
                    {t('lock.unlock')}
                  </Button>
                  <Button variant="ghost" onClick={onSwitchUser}>
                    <UserRound />
                    {t('lock.switchUser')}
                  </Button>
                </Stack>
              </Stack>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
