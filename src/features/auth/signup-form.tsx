'use client';

import { useApolloClient, useMutation } from '@apollo/client/react';
import { SimpleGrid, Stack } from '@chakra-ui/react';
import { useState, type FormEvent } from 'react';
import type { Session } from '@/lib/auth/session';
import { hasErrorCode } from '@/lib/graphql/errors';
import { signupSchema, type SignupValues } from '@/lib/validation/auth';
import { SetupStatusDocument, SignUpOwnerDocument } from './documents';
import { ErrorAlert } from '@/components/error-alert';
import { NameField, PhoneField, PinField } from '@/components/form/fields';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { AuthCard, SubmitButton } from './form-parts';
import { RecoveryCodeNotice } from './recovery-code';

const FIELDS = ['name', 'phone', 'pin', 'confirmPin'] as const;

type SignupField = (typeof FIELDS)[number];

/** Creates the Owner account the first time the app is opened, and logs them in. The Owner's PIN has 6 digits. */
export function SignupForm({ onSuccess }: { onSuccess: (session: Session) => void }) {
  const [values, setValues] = useState<SignupValues>({ name: '', phone: '', pin: '', confirmPin: '', pinLength: 6 });
  // Signed up: the recovery code is shown before going in, since it is never shown again.
  const [done, setDone] = useState<{ session: Session; code: string } | null>(null);
  const errors = useFormErrors(FIELDS);
  const [signUp, { loading }] = useMutation(SignUpOwnerDocument);
  const client = useApolloClient();
  const t = useT();

  function setField(field: SignupField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = signupSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    errors.clear();

    try {
      const { name, phone, pin } = parsed.data;
      const { data } = await signUp({ variables: { input: { name, phone, pin } } });
      const result = data?.signUpOwner;
      if (result?.recoveryCode) {
        setDone({ session: { userId: result.user.id, expiresAt: result.expiresAt }, code: result.recoveryCode });
      }
    } catch (error) {
      errors.showServer(error);
      // Someone else set the shop up first: refresh the setup check so the page moves on to login.
      if (hasErrorCode(error, 'FORBIDDEN')) await client.refetchQueries({ include: [SetupStatusDocument] });
    }
  }

  if (done) {
    return (
      <AuthCard eyebrow={t('signup.eyebrow')} title={t('recovery.title')} subtitle={t('recovery.signupSubtitle')}>
        <RecoveryCodeNotice code={done.code} doneLabel={t('recovery.continue')} onDone={() => onSuccess(done.session)} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      wide
      eyebrow={t('signup.eyebrow')}
      title={t('signup.title')}
      subtitle={t('signup.subtitle')}
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="4">
          <ErrorAlert message={errors.formError} />
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
            <NameField
              label={t('signup.name')}
              placeholder={t('signup.namePlaceholder')}
              value={values.name}
              onChange={(value) => setField('name', value)}
              error={errors.fieldErrors.name}
            />
            <PhoneField value={values.phone} onChange={(value) => setField('phone', value)} error={errors.fieldErrors.phone} />
          </SimpleGrid>
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
            <PinField
              label={t('signup.pinSix')}
              length={values.pinLength}
              value={values.pin}
              onChange={(value) => setField('pin', value)}
              error={errors.fieldErrors.pin}
            />
            <PinField
              label={t('signup.confirmPin')}
              length={values.pinLength}
              value={values.confirmPin}
              onChange={(value) => setField('confirmPin', value)}
              error={errors.fieldErrors.confirmPin}
            />
          </SimpleGrid>
          <SubmitButton loading={loading} loadingText={t('signup.loading')}>
            {t('signup.submit')}
          </SubmitButton>
        </Stack>
      </form>
    </AuthCard>
  );
}
