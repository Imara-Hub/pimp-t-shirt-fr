'use client';

import { Box, Button, Flex, HStack, IconButton, Stack, Text } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { MoneyField, SelectField, TextField } from '@/components/form/fields';
import { useMessage, useT } from '@/lib/i18n/i18n';
import { CASH_ROW, hasReference, PAYMENT_METHODS, type PaymentRow } from '@/lib/payments';
import { Tip } from './tip';

interface PaymentRowsProps {
  rows: PaymentRow[];
  onChange: (rows: PaymentRow[]) => void;
  /** When true, a single row pays the whole amount and shows no amount box (the till). */
  singlePaysAll?: boolean;
  error?: string | undefined;
}

/** How the customer pays: a method per row, split across methods if they like, with a transaction id for non-cash. */
export function PaymentRows({ rows, onChange, singlePaysAll = false, error }: PaymentRowsProps) {
  const update = (index: number, change: Partial<PaymentRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const showAmounts = !singlePaysAll || rows.length > 1;
  const t = useT();
  const translated = useMessage();
  const options = PAYMENT_METHODS.map((method) => ({ value: method, label: t(`payment.${method}`) }));

  return (
    <Stack gap="4">
      <Flex justifyContent="space-between" alignItems="center">
        <Text fontWeight="semibold">{t('payment.title')}</Text>
        <Button size="xs" variant="ghost" onClick={() => onChange([...rows, { ...CASH_ROW, method: 'MPESA' }])}>
          <Plus />
          {t('sell.split')}
        </Button>
      </Flex>
      {rows.map((row, index) => (
        <Stack key={index} gap="3" padding="3" borderRadius="xl" background="bg.muted" data-testid="payment-row">
          <HStack gap="2" alignItems="flex-end">
            <Box flex="1">
              <SelectField
                label={rows.length === 1 ? t('sell.paidBy') : t('payment.number', { index: index + 1 })}
                value={row.method}
                options={options}
                onChange={(method) => update(index, { method })}
              />
            </Box>
            {rows.length > 1 && (
              <Tip label={t('payment.removeRow', { index: index + 1 })}>
                <IconButton
                  variant="ghost"
                  size="xl"
                  aria-label={t('payment.removeRow', { index: index + 1 })}
                  onClick={() => onChange(rows.filter((_, i) => i !== index))}
                >
                  <Trash2 />
                </IconButton>
              </Tip>
            )}
          </HStack>
          {showAmounts && <MoneyField label={t('payment.amount')} value={row.amount} onChange={(amount) => update(index, { amount })} />}
          {hasReference(row.method) && (
            <TextField
              label={t('sell.reference')}
              name={`reference-${index}`}
              placeholder={t('payment.referencePlaceholder')}
              value={row.reference}
              onChange={(reference) => update(index, { reference })}
            />
          )}
        </Stack>
      ))}
      {error && (
        <Text color="fg.error" fontSize="sm">
          {translated(error)}
        </Text>
      )}
    </Stack>
  );
}
