'use client';

import { useMutation } from '@apollo/client/react';
import { Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FigureStrip, type StripFigure } from '@/components/figure-strip';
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

/** Cashier's-day bar: two figures a line on phones, as many as fit on wider screens. */
const STRIP_COLUMNS = { base: 'repeat(2, minmax(0, 1fr))', md: 'repeat(auto-fit, minmax(150px, 1fr))' } as const;

/**
 * What a shift has taken so far, as one slim bar: when it opened today (the day opens by itself each morning), the sales, the cash the drawer should hold, the
 * money by payment method and its total, and the count with over or short once made.
 */
export function ShiftSummary({ shift }: { shift: Shift }) {
  const takings = usedTakings(shift);
  const total = takings.reduce((sum, taking) => sum + taking.amount, 0);
  const t = useT();
  const dates = useDates();
  const figures: StripFigure[] = [
    { key: 'opened', label: t('myShift.opened'), value: dates.clock(shift.openedAt) },
    { key: 'sales', label: t('myShift.sales'), value: String(shift.salesCount) },
    { key: 'expected', label: t('myShift.expected'), value: formatMoney(shift.expectedCash) },
    ...(takings.length === 0
      ? [{ key: 'taken', label: t('myShift.taken'), value: <Text as="span" fontWeight="normal" color="fg.muted">{t('myShift.nothing')}</Text> }]
      : [
          ...takings.map((taking) => ({ key: taking.method, label: t(`payment.${taking.method}`), value: formatMoney(taking.amount), testId: 'shift-taking' })),
          { key: 'total', label: shift.refundsCount > 0 ? t('myShift.takenLessRefunds') : t('myShift.total'), value: formatMoney(total) },
        ]),
    ...(shift.countedCash === null || shift.cashDifference === null
      ? []
      : [
          { key: 'counted', label: t('myShift.countedRow'), value: formatMoney(shift.countedCash) },
          { key: 'difference', label: t('col.overShort'), value: <DifferenceBadge difference={shift.cashDifference} /> },
        ]),
  ];
  return <FigureStrip figures={figures} templateColumns={STRIP_COLUMNS} testId="shift-summary" />;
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
