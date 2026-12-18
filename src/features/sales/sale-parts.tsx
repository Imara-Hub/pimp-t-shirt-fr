'use client';

import { useMutation } from '@apollo/client/react';
import { Badge, Box, Button, Separator, Stack, Text } from '@chakra-ui/react';
import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { AmountRow } from '@/components/amount-row';
import { ViewDialog } from '@/components/dialog-shell';
import { FormDialog } from '@/components/form-dialog';
import { TextField } from '@/components/form/fields';
import { MyShiftDocument } from '@/features/shifts/documents';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { formatMoney } from '@/lib/money';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/lib/i18n/i18n';
import { formatTime } from '@/lib/time';
import { reasonSchema } from '@/lib/validation/reason';
import type { Sale } from './cart';
import { RefundSaleDocument } from './documents';

/** "Completed" or "Refunded" as a badge. */
export function SaleStatusBadge({ sale }: { sale: Sale }) {
  return sale.status === 'REFUNDED' ? (
    <Badge colorPalette="red" variant="subtle">
      Refunded
    </Badge>
  ) : (
    <Badge colorPalette="green" variant="subtle">
      Completed
    </Badge>
  );
}

/** What was sold and how it was paid: the body of the receipt and of the sale details. */
export function SaleDetails({ sale, change }: { sale: Sale; change?: number | null }) {
  const t = useT();
  return (
    <Stack gap="3" data-testid="sale-details">
      <Text fontSize="sm" color="fg.muted">
        {formatTime(sale.createdAt)} · {sale.cashierName}
        {sale.customer && ` · ${sale.customer.name} (${formatPhone(sale.customer.phone)})`}
      </Text>
      <Stack gap="2">
        {sale.lines.map((line) => (
          <Box key={line.sku}>
            <AmountRow left={`${line.quantity} × ${line.productName} · ${line.colour} · ${line.size}`} right={formatMoney(line.lineTotal)} />
            {line.quantity > 1 && (
              <Text fontSize="xs" color="fg.muted">
                {t('receipt.each', { amount: formatMoney(line.unitPrice) })}
              </Text>
            )}
          </Box>
        ))}
      </Stack>
      <Separator />
      <AmountRow left={t('receipt.total')} right={formatMoney(sale.total)} strong />
      {sale.payments.map((payment, index) => (
        <AmountRow
          key={index}
          left={`${t(`payment.${payment.method}`)}${payment.reference ? ` (${payment.reference})` : ''}`}
          right={formatMoney(payment.amount)}
        />
      ))}
      {change != null && change > 0 && <AmountRow left={t('receipt.change')} right={formatMoney(change)} strong />}
      {sale.refund && (
        <Box background="red.subtle" color="red.fg" borderRadius="xl" padding="3" fontSize="sm">
          Refunded by {sale.refund.actorName} on {formatTime(sale.refund.refundedAt)}: {sale.refund.reason}
        </Box>
      )}
    </Stack>
  );
}

/** A sold sale's details; Owner and Manager can refund it from here. `onRefunded` lets the opener update its own figures. */
export function SaleDialog({
  sale,
  canRefund,
  onClose,
  onRefunded,
}: {
  sale: Sale;
  canRefund: boolean;
  onClose: () => void;
  onRefunded?: () => void;
}) {
  const [refunding, setRefunding] = useState(false);
  return (
    <>
      <ViewDialog
        title={sale.number}
        onClose={onClose}
        footer={
          <>
            {canRefund && sale.status === 'COMPLETED' && (
              <Button variant="outline" colorPalette="red" onClick={() => setRefunding(true)}>
                <Undo2 />
                Refund
              </Button>
            )}
            <Button onClick={onClose}>Done</Button>
          </>
        }
      >
        <SaleStatusBadge sale={sale} />
        <SaleDetails sale={sale} />
      </ViewDialog>
      {refunding && (
        <RefundDialog
          sale={sale}
          onClose={() => setRefunding(false)}
          // This dialog shows the sale as it was opened; closing it shows the refunded sale in the list.
          onRefunded={() => {
            onRefunded?.();
            onClose();
          }}
        />
      )}
    </>
  );
}

const REFUND_FIELDS = ['reason'] as const;

function RefundDialog({ sale, onClose, onRefunded }: { sale: Sale; onClose: () => void; onRefunded: () => void }) {
  const [reason, setReason] = useState('');
  const errors = useFormErrors(REFUND_FIELDS);
  const [refund, { loading }] = useMutation(RefundSaleDocument, { refetchQueries: [MyShiftDocument] });

  async function submit() {
    const parsed = reasonSchema.safeParse({ reason });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => refund({ variables: { id: sale.id, input: parsed.data } }))) onRefunded();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={`Refund ${sale.number}?`}
      description={`${formatMoney(sale.total)} is paid back out of your shift the way it came in, and the shirts go back on the shelf.`}
      submitLabel="Refund"
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <TextField
        label="Why"
        name="reason"
        placeholder="e.g. Wrong size"
        value={reason}
        onChange={setReason}
        error={errors.fieldErrors.reason}
      />
    </FormDialog>
  );
}
