'use client';

import { useMutation } from '@apollo/client/react';
import { Button, Card, Flex, Heading, Stack, Text } from '@chakra-ui/react';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PinField, PinLengthToggle } from '@/components/form/fields';
import { notifySaved } from '@/components/toaster';
import { useAuth } from '@/lib/auth/auth-context';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { changePinSchema, type ChangePinValues } from '@/lib/validation/auth';
import { ChangeMyPinDocument } from './documents';

const FIELDS = ['currentPin', 'newPin', 'confirmPin'] as const;

/**
 * Shown instead of every page to an Owner or Manager still on a 4-digit PIN: the server refuses everything else
 * until they choose a 6-digit one. Their other sessions end; this one carries on.
 */
export function ChangePinScreen({ onSignOut }: { onSignOut: () => void }) {
  const { signIn } = useAuth();
  const [values, setValues] = useState<ChangePinValues>({ currentPin: '', currentLength: 4, newPin: '', confirmPin: '' });
  const errors = useFormErrors(FIELDS);
  const [change, { loading }] = useMutation(ChangeMyPinDocument);
  const t = useT();
  const set = (change: Partial<ChangePinValues>) => setValues((current) => ({ ...current, ...change }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = changePinSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { currentPin, newPin } = parsed.data;
    // The answer carries `mustChangePin: false` for this user, so the cache lets the pages back in.
    const saved = await errors.attempt(async () => {
      const { data } = await change({ variables: { input: { currentPin, newPin } } });
      if (data) signIn({ userId: data.changeMyPin.user.id, expiresAt: data.changeMyPin.expiresAt });
    });
    if (saved) notifySaved(t('pin.saved'));
    else set({ currentPin: '' });
  }

  return (
    <Flex justifyContent="center" paddingY={{ base: '2', md: '8' }}>
      <Card.Root width="full" maxWidth="lg" borderRadius="2xl" borderColor="border.muted" boxShadow="sm" data-testid="change-pin">
        <form onSubmit={submit} noValidate>
          <Card.Body gap="5">
            <Stack gap="2">
              <Flex boxSize="11" alignItems="center" justifyContent="center" borderRadius="xl" background="brand.subtle" color="brand.solid">
                <ShieldCheck size={22} />
              </Flex>
              <Heading size="xl">{t('pin.title')}</Heading>
              <Text color="fg.muted">{t('pin.hint')}</Text>
            </Stack>
            <ErrorAlert message={errors.formError} />
            <PinField
              label={t('pin.current')}
              action={
                <PinLengthToggle
                  value={values.currentLength}
                  onChange={(currentLength) => set({ currentLength, currentPin: values.currentPin.slice(0, currentLength) })}
                />
              }
              length={values.currentLength}
              value={values.currentPin}
              onChange={(currentPin) => set({ currentPin })}
              error={errors.fieldErrors.currentPin}
            />
            <PinField
              label={t('pin.new')}
              length={6}
              value={values.newPin}
              onChange={(newPin) => set({ newPin })}
              error={errors.fieldErrors.newPin}
            />
            <PinField
              label={t('pin.confirm')}
              length={6}
              value={values.confirmPin}
              onChange={(confirmPin) => set({ confirmPin })}
              error={errors.fieldErrors.confirmPin}
            />
            <Stack gap="2">
              <Button type="submit" size="lg" fontWeight="semibold" loading={loading} loadingText={t('pin.saving')}>
                {t('pin.save')}
              </Button>
              <Button variant="ghost" onClick={onSignOut}>
                <LogOut />
                {t('shell.logOut')}
              </Button>
            </Stack>
          </Card.Body>
        </form>
      </Card.Root>
    </Flex>
  );
}
