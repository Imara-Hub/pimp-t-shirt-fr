'use client';

import { useMutation } from '@apollo/client/react';
import { Link, Stack } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useState, type FormEvent } from 'react';
import type { Session } from '@/lib/auth/session';
import { loginSchema, type LoginValues, type PinLength } from '@/lib/validation/auth';
import { LoginDocument } from './documents';
import { ErrorAlert } from '@/components/error-alert';
import { PhoneField, PinField, PinLengthToggle } from '@/components/form/fields';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { AuthCard, SubmitButton } from './form-parts';

const FIELDS = ['phone', 'pin'] as const;

type LoginField = (typeof FIELDS)[number];

export function LoginForm({ onSuccess }: { onSuccess: (session: Session) => void }) {
  const [values, setValues] = useState<LoginValues>({ phone: '', pin: '', pinLength: 4 });
  const errors = useFormErrors(FIELDS);
  const [login, { loading }] = useMutation(LoginDocument);
  const t = useT();

  function setField(field: LoginField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function setPinLength(pinLength: PinLength) {
    setValues((current) => ({ ...current, pinLength, pin: current.pin.slice(0, pinLength) }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    errors.clear();

    try {
      const { phone, pin } = parsed.data;
      const { data } = await login({ variables: { input: { phone, pin } } });
      if (data) onSuccess({ userId: data.login.user.id, expiresAt: data.login.expiresAt });
    } catch (error) {
      errors.showServer(error);
      setField('pin', '');
    }
  }

  return (
    <AuthCard
      eyebrow={t('login.eyebrow')}
      title={t('login.title')}
      subtitle={t('login.subtitle')}
      footer={
        <>
          {t('login.footer')}{' '}
          <Link asChild color="brand.fg" fontWeight="semibold">
            <NextLink href="/recover">{t('login.forgotOwner')}</NextLink>
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="4">
          <ErrorAlert message={errors.formError} />
          <PhoneField value={values.phone} onChange={(value) => setField('phone', value)} error={errors.fieldErrors.phone} />
          <PinField
            label={t('login.pin')}
            action={<PinLengthToggle value={values.pinLength} onChange={setPinLength} />}
            length={values.pinLength}
            value={values.pin}
            onChange={(value) => setField('pin', value)}
            error={errors.fieldErrors.pin}
          />
          <SubmitButton loading={loading} loadingText={t('login.loading')}>
            {t('login.submit')}
          </SubmitButton>
        </Stack>
      </form>
    </AuthCard>
  );
}
