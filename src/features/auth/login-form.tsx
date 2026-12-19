'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Avatar, Button, Link, SimpleGrid, Spinner, Stack, Text } from '@chakra-ui/react';
import { ArrowLeft } from 'lucide-react';
import NextLink from 'next/link';
import { useState, type FormEvent } from 'react';
import type { LoginNamesQuery } from '@/gql/graphql';
import type { Session } from '@/lib/auth/session';
import { pinEntrySchema, type PinLength } from '@/lib/validation/auth';
import { LoginDocument, LoginNamesDocument } from './documents';
import { ErrorAlert } from '@/components/error-alert';
import { PinField, PinLengthToggle } from '@/components/form/fields';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { AuthCard, SubmitButton } from './form-parts';

type Person = LoginNamesQuery['loginNames'][number];

/** Tap your name, then type your PIN. */
export function LoginForm({ onSuccess }: { onSuccess: (session: Session) => void }) {
  const [person, setPerson] = useState<Person | null>(null);
  const t = useT();

  return (
    <AuthCard
      eyebrow={t('login.eyebrow')}
      title={person ? t('login.hello', { name: person.name }) : t('login.title')}
      subtitle={person ? t('login.pinSubtitle') : t('login.subtitle')}
      footer={
        <>
          {t('login.footer')}{' '}
          <Link asChild color="brand.fg" fontWeight="semibold">
            <NextLink href="/recover">{t('login.forgotOwner')}</NextLink>
          </Link>
        </>
      }
    >
      {person ? <PinStep person={person} onBack={() => setPerson(null)} onSuccess={onSuccess} /> : <NameStep onPick={setPerson} />}
    </AuthCard>
  );
}

function NameStep({ onPick }: { onPick: (person: Person) => void }) {
  const { data, error } = useQuery(LoginNamesDocument, { fetchPolicy: 'network-only' });
  if (error) return <ErrorAlert message={readGraphQLError(error).message} />;
  if (!data) return <Spinner size="lg" color="brand.solid" />;
  return (
    <SimpleGrid columns={{ base: 2, sm: 3 }} gap="3">
      {data.loginNames.map((person) => (
        <Button
          key={person.id}
          aria-label={person.name}
          variant="outline"
          height="auto"
          paddingY="4"
          flexDirection="column"
          gap="2"
          borderRadius="xl"
          onClick={() => onPick(person)}
        >
          <Avatar.Root size="md">
            <Avatar.Fallback name={person.name} />
          </Avatar.Root>
          <Text fontWeight="semibold" whiteSpace="normal" textAlign="center">
            {person.name}
          </Text>
        </Button>
      ))}
    </SimpleGrid>
  );
}

const FIELDS = ['pin'] as const;

function PinStep({ person, onBack, onSuccess }: { person: Person; onBack: () => void; onSuccess: (session: Session) => void }) {
  const [pin, setPin] = useState('');
  const [pinLength, setPinLength] = useState<PinLength>(4);
  const errors = useFormErrors(FIELDS);
  const [login, { loading }] = useMutation(LoginDocument);
  const t = useT();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = pinEntrySchema.safeParse({ pin, pinLength });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    errors.clear();
    try {
      const { data } = await login({ variables: { input: { userId: person.id, pin } } });
      if (data) onSuccess({ userId: data.login.user.id, expiresAt: data.login.expiresAt });
    } catch (error) {
      errors.showServer(error);
      setPin('');
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Stack gap="4">
        <ErrorAlert message={errors.formError} />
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
          error={errors.fieldErrors.pin}
        />
        <SubmitButton loading={loading} loadingText={t('login.loading')}>
          {t('login.submit')}
        </SubmitButton>
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft />
          {t('login.notYou')}
        </Button>
      </Stack>
    </form>
  );
}
