'use client';

import { Box, Button, Flex, HStack, IconButton, Stack, Text } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { MoneyField, SelectField, TextField } from '@/components/form/fields';
import { CASH_ROW, hasReference, PAYMENT_OPTIONS, type PaymentRow } from '@/lib/payments';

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

  return (
    <Stack gap="4">
      <Flex justifyContent="space-between" alignItems="center">
        <Text fontWeight="semibold">Payment</Text>
        <Button size="xs" variant="ghost" onClick={() => onChange([...rows, { ...CASH_ROW, method: 'MPESA' }])}>
          <Plus />
          Split payment
        </Button>
      </Flex>
      {rows.map((row, index) => (
        <Stack key={index} gap="3" padding="3" borderRadius="xl" background="bg.muted" data-testid="payment-row">
          <HStack gap="2" alignItems="flex-end">
            <Box flex="1">
              <SelectField
                label={rows.length === 1 ? 'Paid by' : `Payment ${index + 1}`}
                value={row.method}
                options={PAYMENT_OPTIONS}
                onChange={(method) => update(index, { method })}
              />
            </Box>
            {rows.length > 1 && (
              <IconButton
                variant="ghost"
                size="xl"
                aria-label={`Remove payment ${index + 1}`}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <Trash2 />
              </IconButton>
            )}
          </HStack>
          {showAmounts && <MoneyField label="Amount" value={row.amount} onChange={(amount) => update(index, { amount })} />}
          {hasReference(row.method) && (
            <TextField
              label="Transaction ID (optional)"
              name={`reference-${index}`}
              placeholder="e.g. QK12AB34CD"
              value={row.reference}
              onChange={(reference) => update(index, { reference })}
            />
          )}
        </Stack>
      ))}
      {error && (
        <Text color="fg.error" fontSize="sm">
          {error}
        </Text>
      )}
    </Stack>
  );
}
