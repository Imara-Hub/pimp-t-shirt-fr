'use client';

import { useMutation } from '@apollo/client/react';
import { Link, Stack } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useState, type FormEvent } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PhoneField, PinField, TextField } from '@/components/form/fields';
import type { Session } from '@/lib/auth/session';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { recoverSchema, type RecoverValues } from '@/lib/validation/auth';
import { RecoverOwnerPinDocument } from './documents';
import { AuthCard, SubmitButton } from './form-parts';
import { RecoveryCodeNotice } from './recovery-code';

const FIELDS = ['phone', 'recoveryCode', 'newPin', 'confirmPin'] as const;

/**
 * "Forgot PIN?": an Owner sets a new 6-digit PIN with their recovery code, then sees the new code that replaces it
 * before going in. Staff ask the Owner instead.
 */
export function RecoverForm({ onSuccess }: { onSuccess: (session: Session) => void }) {
  const [values, setValues] = useState<RecoverValues>({ phone: '', recoveryCode: '', newPin: '', confirmPin: '' });
  const [done, setDone] = useState<{ session: Session; code: string } | null>(null);
  const errors = useFormErrors(FIELDS);
  const [recover, { loading }] = useMutation(RecoverOwnerPinDocument);
  const t = useT();
  const set = (change: Partial<RecoverValues>) => setValues((current) => ({ ...current, ...change }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = recoverSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { phone, recoveryCode, newPin } = parsed.data;
    await errors.attempt(async () => {
      const { data } = await recover({ variables: { input: { phone, recoveryCode, newPin } } });
      const result = data?.recoverOwnerPin;
      if (result?.recoveryCode) {
        setDone({ session: { userId: result.user.id, expiresAt: result.expiresAt }, code: result.recoveryCode });
      }
    });
  }

  if (done) {
    return (
      <AuthCard eyebrow={t('recover.eyebrow')} title={t('recover.doneTitle')} subtitle={t('recover.doneSubtitle')}>
        <RecoveryCodeNotice code={done.code} doneLabel={t('recovery.continue')} onDone={() => onSuccess(done.session)} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow={t('recover.eyebrow')}
      title={t('recover.title')}
      subtitle={t('recover.subtitle')}
      footer={
        <Link asChild color="brand.fg" fontWeight="semibold">
          <NextLink href="/login">{t('recover.back')}</NextLink>
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="4">
          <ErrorAlert message={errors.formError} />
          <PhoneField value={values.phone} onChange={(phone) => set({ phone })} error={errors.fieldErrors.phone} />
          <TextField
            label={t('recover.code')}
            name="recoveryCode"
            placeholder="XXXX-XXXX-XXXX-XXXX"
            value={values.recoveryCode}
            onChange={(recoveryCode) => set({ recoveryCode })}
            error={errors.fieldErrors.recoveryCode}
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
          <SubmitButton loading={loading} loadingText={t('pin.saving')}>
            {t('recover.submit')}
          </SubmitButton>
        </Stack>
      </form>
    </AuthCard>
  );
}
