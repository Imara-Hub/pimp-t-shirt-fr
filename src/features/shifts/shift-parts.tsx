'use client';

import { useMutation } from '@apollo/client/react';
import { Flex, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { MoneyField, TextField } from '@/components/form/fields';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import { closeShiftSchema, type CloseShiftValues } from '@/lib/validation/shift';
import { CloseShiftDocument } from './documents';
import { DifferenceBadge } from './difference-badge';
import { differenceLabel, usedTakings, type Shift } from './shift';
import { notifySaved } from '@/components/toaster';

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

/** What a shift has taken so far, and the cash the drawer should hold. */
export function ShiftSummary({ shift }: { shift: Shift }) {
  const takings = usedTakings(shift);
  const t = useT();
  const dates = useDates();
  return (
    <Stack gap="5">
      <SimpleGrid columns={{ base: 2, md: 3 }} gap="5">
        <Figure label={t('myShift.opened')} value={dates.time(shift.openedAt)} />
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
  const [close, { loading }] = useMutation(CloseShiftDocument);
  const difference = values.countedCash === '' ? null : Number(values.countedCash) - shift.expectedCash;
  const t = useT();

  async function submit() {
    const parsed = closeShiftSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => close({ variables: { id: shift.id, input: parsed.data } }))) {
      notifySaved(t('toast.shiftClosed'));
      onClose();
    }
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
