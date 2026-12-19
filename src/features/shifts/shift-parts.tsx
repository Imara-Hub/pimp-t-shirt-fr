'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid, Table } from '@chakra-ui/react';
import { useState } from 'react';
import { FigureRows, NoWrapCell, TableView } from '@/components/data-table';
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

/**
 * What a shift has taken so far, as two tables side by side (one under the other on phones): the drawer (when it
 * opened, the sales, the cash it should hold, and the count once made), and the money taken by payment method.
 */
export function ShiftSummary({ shift }: { shift: Shift }) {
  const takings = usedTakings(shift);
  const total = takings.reduce((sum, taking) => sum + taking.amount, 0);
  const t = useT();
  const dates = useDates();
  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: '4', md: '8' }} alignItems="start">
      <TableView columns={[{ label: t('myShift.drawer') }, { label: t('myShift.soFar'), numeric: true }]}>
        <FigureRows
          rows={[
            { label: t('myShift.opened'), value: dates.time(shift.openedAt) },
            { label: t('myShift.sales'), value: String(shift.salesCount) },
            { label: t('myShift.expected'), value: formatMoney(shift.expectedCash), strong: true },
            ...(shift.countedCash === null ? [] : [{ label: t('myShift.countedRow'), value: formatMoney(shift.countedCash) }]),
          ]}
        />
        {shift.cashDifference !== null && shift.countedCash !== null && (
          <Table.Row>
            <Table.Cell>{t('col.overShort')}</Table.Cell>
            <Table.Cell textAlign="end">
              <DifferenceBadge difference={shift.cashDifference} />
            </Table.Cell>
          </Table.Row>
        )}
      </TableView>
      <TableView
        columns={[
          { label: shift.refundsCount > 0 ? t('myShift.takenLessRefunds') : t('myShift.taken') },
          { label: t('col.amount'), numeric: true },
        ]}
      >
        {takings.length === 0 ? (
          <Table.Row>
            <Table.Cell colSpan={2} color="fg.muted">
              {t('myShift.nothing')}
            </Table.Cell>
          </Table.Row>
        ) : (
          <>
            {takings.map((taking) => (
              <Table.Row key={taking.method} data-testid="shift-taking">
                <Table.Cell>{t(`payment.${taking.method}`)}</Table.Cell>
                <NoWrapCell textAlign="end">{formatMoney(taking.amount)}</NoWrapCell>
              </Table.Row>
            ))}
            <FigureRows rows={[{ label: t('myShift.total'), value: formatMoney(total), strong: true }]} />
          </>
        )}
      </TableView>
    </SimpleGrid>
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
