'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Link, SimpleGrid, Spinner, Stack } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useState, type FormEvent } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PhoneField, PinField, PinLengthToggle } from '@/components/form/fields';
import type { JoinInviteQuery } from '@/gql/graphql';
import { AcceptInviteDocument, JoinInviteDocument } from '@/features/staff/documents';
import { isManager } from '@/lib/access';
import type { Session } from '@/lib/auth/session';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';
import { acceptInviteSchema, type AcceptInviteValues } from '@/lib/validation/staff';
import { AuthCard, SubmitButton } from './form-parts';

/** A link from the Owner: joining (PIN, and a phone if they like; Owners must) or choosing a new PIN, then straight in. */
export function JoinForm({ token, onSuccess }: { token: string; onSuccess: (session: Session) => void }) {
  const { data, error } = useQuery(JoinInviteDocument, { variables: { token } });
  // Once used, the link is gone: the fresh login must not then show it as "no longer works" while the app opens.
  const [joined, setJoined] = useState(false);
  const t = useT();

  function join(session: Session) {
    setJoined(true);
    onSuccess(session);
  }

  if (joined) return <Spinner size="lg" color="brand.solid" />;
  if (error) {
    return (
      <AuthCard
        eyebrow={t('join.eyebrow')}
        title={t('join.goneTitle')}
        subtitle={readGraphQLError(error).message}
        footer={
          <Link asChild color="brand.fg" fontWeight="semibold">
            <NextLink href="/login">{t('join.toLogin')}</NextLink>
          </Link>
        }
      />
    );
  }
  if (!data) return <Spinner size="lg" color="brand.solid" />;
  return <AcceptForm token={token} invite={data.invite} onSuccess={join} />;
}

const FIELDS = ['phone', 'pin', 'confirmPin'] as const;

function AcceptForm({
  token,
  invite,
  onSuccess,
}: {
  token: string;
  invite: JoinInviteQuery['invite'];
  onSuccess: (session: Session) => void;
}) {
  const sixOnly = isManager(invite.role);
  const joining = invite.kind === 'JOIN';
  const [values, setValues] = useState<AcceptInviteValues>({ phone: '', pin: '', confirmPin: '', pinLength: sixOnly ? 6 : 4 });
  const errors = useFormErrors(FIELDS);
  const [accept, { loading }] = useMutation(AcceptInviteDocument);
  const t = useT();
  const set = (change: Partial<AcceptInviteValues>) => setValues((current) => ({ ...current, ...change }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = acceptInviteSchema.safeParse(joining ? values : { ...values, phone: undefined });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { phone, pin } = parsed.data;
    await errors.attempt(async () => {
      const { data } = await accept({ variables: { input: { token, phone: phone ?? null, pin } } });
      if (data) onSuccess({ userId: data.acceptInvite.user.id, expiresAt: data.acceptInvite.expiresAt });
    });
  }

  return (
    <AuthCard
      eyebrow={t('join.eyebrow')}
      title={t(joining ? 'join.title' : 'join.resetTitle', { name: invite.name })}
      subtitle={joining ? t('join.subtitle', { role: t(`role.${invite.role}`) }) : t('join.resetSubtitle')}
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap="4">
          <ErrorAlert message={errors.formError} />
          {joining && (
            <PhoneField
              label={invite.role === 'OWNER' ? undefined : t('join.phoneOptional')}
              value={values.phone ?? ''}
              onChange={(phone) => set({ phone })}
              error={errors.fieldErrors.phone}
            />
          )}
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
            <PinField
              label={t('join.pin')}
              action={
                sixOnly ? undefined : (
                  <PinLengthToggle
                    value={values.pinLength}
                    onChange={(pinLength) => set({ pinLength, pin: values.pin.slice(0, pinLength), confirmPin: values.confirmPin.slice(0, pinLength) })}
                  />
                )
              }
              length={values.pinLength}
              value={values.pin}
              onChange={(pin) => set({ pin })}
              error={errors.fieldErrors.pin}
            />
            <PinField
              label={t('join.confirmPin')}
              length={values.pinLength}
              value={values.confirmPin}
              onChange={(confirmPin) => set({ confirmPin })}
              error={errors.fieldErrors.confirmPin}
            />
          </SimpleGrid>
          <SubmitButton loading={loading} loadingText={t('join.loading')}>
            {t(joining ? 'join.submit' : 'join.resetSubmit')}
          </SubmitButton>
        </Stack>
      </form>
    </AuthCard>
  );
}
