'use client';

import { Button, Flex, HStack, SimpleGrid, Stack, Text, Wrap } from '@chakra-ui/react';
import { Plus } from 'lucide-react';
import { MoneyField, TextField } from '@/components/form/fields';
import { PaymentRows } from '@/components/payment-rows';
import { useT } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { CASH_ROW, hasReference, PAYMENT_METHODS, type PaymentRow } from '@/lib/payments';
import { quickCash } from './cart';

/**
 * How the customer pays. One payment: a big button per method, plus the transaction id for mobile money and bank.
 * Split across methods: a row per payment with its amount.
 */
export function PaymentChoice({ rows, onChange }: { rows: PaymentRow[]; onChange: (rows: PaymentRow[]) => void }) {
  const t = useT();
  const [row] = rows;
  if (rows.length > 1 || !row) return <PaymentRows rows={rows} onChange={onChange} singlePaysAll />;

  return (
    <Stack gap="3">
      <Flex justifyContent="space-between" alignItems="center">
        <Text fontWeight="semibold">{t('sell.paidBy')}</Text>
        <Button size="xs" variant="ghost" onClick={() => onChange([...rows, { ...CASH_ROW, method: 'MPESA' }])}>
          <Plus />
          {t('sell.split')}
        </Button>
      </Flex>
      <SimpleGrid columns={{ base: 2, sm: 3 }} gap="2" role="radiogroup" aria-label={t('sell.paidBy')}>
        {PAYMENT_METHODS.map((method) => {
          const selected = row.method === method;
          return (
            <Button
              key={method}
              role="radio"
              aria-checked={selected}
              height="12"
              variant={selected ? 'solid' : 'outline'}
              fontWeight={selected ? 'bold' : 'medium'}
              onClick={() => onChange([{ ...row, method }])}
              data-testid="payment-method"
            >
              {t(`payment.${method}`)}
            </Button>
          );
        })}
      </SimpleGrid>
      {hasReference(row.method) && (
        <TextField
          label={t('sell.reference')}
          name="reference"
          placeholder={t('payment.referencePlaceholder')}
          value={row.reference}
          onChange={(reference) => onChange([{ ...row, reference }])}
        />
      )}
    </Stack>
  );
}

/** What the customer handed over in cash: quick buttons for the usual notes, and the change to give (or how much is missing). */
export function CashReceived({
  due,
  received,
  onChange,
}: {
  /** The cash part of the sale. */
  due: number;
  received: string;
  onChange: (received: string) => void;
}) {
  const t = useT();
  const amounts = due > 0 ? [due, ...quickCash(due)] : [];
  const difference = received === '' || due === 0 ? null : Number(received) - due;

  return (
    <Stack gap="2">
      <MoneyField label={t('sell.cashReceived')} value={received} onChange={onChange} />
      {amounts.length > 0 && (
        <Wrap gap="2">
          {amounts.map((amount, index) => (
            <Button
              key={amount}
              size="sm"
              variant={received === String(amount) ? 'solid' : 'subtle'}
              onClick={() => onChange(String(amount))}
            >
              {index === 0 ? t('sell.exact') : formatMoney(amount)}
            </Button>
          ))}
        </Wrap>
      )}
      {difference !== null &&
        (difference >= 0 ? (
          <HStack justifyContent="space-between" padding="3" borderRadius="xl" background="green.subtle" color="green.fg" data-testid="change-due">
            <Text fontWeight="semibold">{t('sell.change')}</Text>
            <Text fontWeight="black" fontSize="xl">
              {formatMoney(difference)}
            </Text>
          </HStack>
        ) : (
          <Text padding="3" borderRadius="xl" background="red.subtle" color="red.fg" fontWeight="semibold" fontSize="sm">
            {t('sell.short', { amount: formatMoney(-difference) })}
          </Text>
        ))}
    </Stack>
  );
}
