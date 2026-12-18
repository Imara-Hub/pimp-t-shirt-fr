'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, Card, Flex, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { LockKeyhole, PlayCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { FormDialog } from '@/components/form-dialog';
import { MoneyField, TextField } from '@/components/form/fields';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import { closeShiftSchema, openShiftSchema, type CloseShiftValues } from '@/lib/validation/shift';
import { CloseShiftDocument, MyShiftDocument, OpenShiftDocument } from './documents';
import { DifferenceBadge } from './difference-badge';
import { differenceLabel, usedTakings, type Shift } from './shift';

const OPEN_FIELDS = ['openingFloat'] as const;

/** Shown when the person has no open shift: count the drawer and start. */
export function OpenShiftCard() {
  const [openingFloat, setOpeningFloat] = useState('');
  const errors = useFormErrors(OPEN_FIELDS);
  const [open, { loading }] = useMutation(OpenShiftDocument, { refetchQueries: [MyShiftDocument], awaitRefetchQueries: true });
  const t = useT();

  async function submit() {
    const parsed = openShiftSchema.safeParse({ openingFloat });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    await errors.attempt(() => open({ variables: { input: parsed.data } }));
  }

  return (
    <Card.Root borderRadius="2xl" borderWidth="0" maxWidth="md">
      <Card.Body
        as="form"
        gap="5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Stack gap="1">
          <Text fontWeight="bold" fontSize="lg">
            {t('shift.openTitle')}
          </Text>
          <Text color="fg.muted">{t('shift.openHint')}</Text>
        </Stack>
        <ErrorAlert message={errors.formError} />
        <MoneyField
          label={t('shift.float')}
          value={openingFloat}
          onChange={setOpeningFloat}
          error={errors.fieldErrors.openingFloat}
        />
        <Button type="submit" loading={loading} fontWeight="bold">
          <PlayCircle />
          {t('shift.open')}
        </Button>
      </Card.Body>
    </Card.Root>
  );
}

/** Shows `children` with the person's open shift, or the form to open one when they have none. */
export function WithOpenShift({ children }: { children: (shift: Shift) => ReactNode }) {
  const { data, error } = useQuery(MyShiftDocument, { fetchPolicy: 'cache-and-network' });
  if (error) return <ErrorAlert message={readGraphQLError(error).message} />;
  if (!data) return <Skeleton height="48" borderRadius="2xl" />;
  return data.myShift ? children(data.myShift) : <OpenShiftCard />;
}

/** One figure in the shift summary. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap="0.5">
      <Text fontSize="sm" color="fg.muted">
        {label}
      </Text>
      <Text fontWeight="bold" fontSize="lg">
        {value}
      </Text>
    </Stack>
  );
}

/** What a shift has taken so far (or took), and the cash the drawer should hold. */
export function ShiftSummary({ shift }: { shift: Shift }) {
  const takings = usedTakings(shift);
  const t = useT();
  const dates = useDates();
  return (
    <Stack gap="5">
      <SimpleGrid columns={{ base: 2, md: 4 }} gap="5">
        <Figure label={t('myShift.opened')} value={dates.time(shift.openedAt)} />
        <Figure label={t('myShift.float')} value={formatMoney(shift.openingFloat)} />
        <Figure label={t('myShift.sales')} value={String(shift.salesCount)} />
        <Figure label={t('myShift.expected')} value={formatMoney(shift.expectedCash)} />
      </SimpleGrid>
      <Stack gap="2">
        <Text fontWeight="semibold">{shift.refundsCount > 0 ? t('myShift.takenLessRefunds') : t('myShift.taken')}</Text>
        {takings.length === 0 ? (
          <Text color="fg.muted" fontSize="sm">
            {t('myShift.nothing')}
          </Text>
        ) : (
          takings.map((taking) => (
            <Flex key={taking.method} justifyContent="space-between" data-testid="shift-taking">
              <Text>{t(`payment.${taking.method}`)}</Text>
              <Text fontWeight="semibold">{formatMoney(taking.amount)}</Text>
            </Flex>
          ))
        )}
      </Stack>
      {shift.countedCash !== null && shift.cashDifference !== null && (
        <Flex gap="3" alignItems="center" flexWrap="wrap">
          <Text>{t('myShift.counted', { amount: formatMoney(shift.countedCash) })}</Text>
          <DifferenceBadge difference={shift.cashDifference} />
        </Flex>
      )}
    </Stack>
  );
}

const CLOSE_FIELDS = ['countedCash', 'note'] as const;

/** Count the drawer and end the shift; shows over or short while typing. */
export function CloseShiftDialog({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const [values, setValues] = useState<CloseShiftValues>({ countedCash: '', note: '' });
  const errors = useFormErrors(CLOSE_FIELDS);
  const [close, { loading }] = useMutation(CloseShiftDocument, { refetchQueries: [MyShiftDocument] });
  const difference = values.countedCash === '' ? null : Number(values.countedCash) - shift.expectedCash;
  const t = useT();

  async function submit() {
    const parsed = closeShiftSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => close({ variables: { id: shift.id, input: parsed.data } }))) onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('shifts.closeName', { name: shift.userName })}
      description={t('myShift.closeHint', { amount: formatMoney(shift.expectedCash) })}
      submitLabel={t('myShift.closeShift')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <MoneyField
        label={t('myShift.countedLabel')}
        value={values.countedCash}
        onChange={(countedCash) => setValues((v) => ({ ...v, countedCash }))}
        error={errors.fieldErrors.countedCash}
        {...(difference === null ? {} : { helper: differenceLabel(t, difference) })}
      />
      <TextField
        label={t('common.noteOptional')}
        name="note"
        placeholder={t('myShift.noteExample')}
        value={values.note}
        onChange={(note) => setValues((v) => ({ ...v, note }))}
        error={errors.fieldErrors.note}
      />
    </FormDialog>
  );
}

/** The person's open shift: the summary and a button to close it. */
export function OpenShiftPanel({ shift }: { shift: Shift }) {
  const [closing, setClosing] = useState(false);
  const t = useT();
  return (
    <Card.Root borderRadius="2xl" borderWidth="0">
      <Card.Header flexDirection="row" justifyContent="space-between" alignItems="center">
        <Badge colorPalette="green" variant="subtle" size="lg">
          {t('myShift.open')}
        </Badge>
        <Button variant="outline" onClick={() => setClosing(true)}>
          <LockKeyhole />
          {t('myShift.closeShift')}
        </Button>
      </Card.Header>
      <Card.Body>
        <ShiftSummary shift={shift} />
      </Card.Body>
      {closing && <CloseShiftDialog shift={shift} onClose={() => setClosing(false)} />}
    </Card.Root>
  );
}
