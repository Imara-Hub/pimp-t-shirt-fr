'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Button, Card, Flex, Heading, Stack, Text } from '@chakra-ui/react';
import { ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PinField, PinLengthToggle } from '@/components/form/fields';
import { notifySaved } from '@/components/toaster';
import { isManager } from '@/lib/access';
import { useAuth } from '@/lib/auth/auth-context';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { changePinSchema, type ChangePinValues } from '@/lib/validation/auth';
import { ChangeMyPinDocument, MeDocument } from './documents';

const FIELDS = ['currentPin', 'newPin', 'confirmPin'] as const;

const EMPTY = { currentPin: '', newPin: '', confirmPin: '' };

/**
 * Anyone changes their own PIN, proving the current one. Owners and Managers choose 6 digits; others pick 4 or 6.
 * Their other sessions end; this one carries on.
 */
export function ChangePinCard() {
  const { data } = useQuery(MeDocument);
  const sixOnly = data ? isManager(data.me.role) : false;
  const { signIn } = useAuth();
  const [values, setValues] = useState<ChangePinValues>({ ...EMPTY, currentLength: sixOnly && !data?.me.mustChangePin ? 6 : 4, newLength: sixOnly ? 6 : 4 });
  const errors = useFormErrors(FIELDS);
  const [change, { loading }] = useMutation(ChangeMyPinDocument);
  const t = useT();
  const set = (change: Partial<ChangePinValues>) => setValues((current) => ({ ...current, ...change }));
  const newLength = sixOnly ? 6 : values.newLength;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = changePinSchema.safeParse({ ...values, newLength });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { currentPin, newPin } = parsed.data;
    // The answer carries `mustChangePin: false` for this user, so the reminder goes away.
    const saved = await errors.attempt(async () => {
      const { data: changed } = await change({ variables: { input: { currentPin, newPin } } });
      if (changed) signIn({ userId: changed.changeMyPin.user.id, expiresAt: changed.changeMyPin.expiresAt });
    });
    if (saved) {
      notifySaved(t('pin.saved'));
      // The PIN they have now is the one just saved.
      set({ ...EMPTY, currentLength: newLength });
    } else set({ currentPin: '' });
  }

  return (
    <Card.Root maxWidth="lg" borderRadius="2xl" borderColor="border.muted" boxShadow="sm" data-testid="change-pin">
      <form onSubmit={submit} noValidate>
        <Card.Body gap="5">
          <Stack gap="2">
            <Flex boxSize="11" alignItems="center" justifyContent="center" borderRadius="xl" background="brand.subtle" color="brand.solid">
              <ShieldCheck size={22} />
            </Flex>
            <Heading size="xl">{t('pin.title')}</Heading>
            <Text color="fg.muted">{t(sixOnly ? 'pin.hintSix' : 'pin.hint')}</Text>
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
            label={t('pin.newAny')}
            action={
              sixOnly ? undefined : (
                <PinLengthToggle
                  value={values.newLength}
                  onChange={(length) => set({ newLength: length, newPin: values.newPin.slice(0, length), confirmPin: values.confirmPin.slice(0, length) })}
                />
              )
            }
            length={newLength}
            value={values.newPin}
            onChange={(newPin) => set({ newPin })}
            error={errors.fieldErrors.newPin}
          />
          <PinField
            label={t('pin.confirm')}
            length={newLength}
            value={values.confirmPin}
            onChange={(confirmPin) => set({ confirmPin })}
            error={errors.fieldErrors.confirmPin}
          />
          <Button type="submit" size="lg" fontWeight="semibold" loading={loading} loadingText={t('pin.saving')}>
            {t('pin.save')}
          </Button>
        </Card.Body>
      </form>
    </Card.Root>
  );
}
