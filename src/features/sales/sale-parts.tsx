'use client';

import { useMutation } from '@apollo/client/react';
import { Badge, Box, Button, Flex, Separator, Stack, Text } from '@chakra-ui/react';
import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { ViewDialog } from '@/components/dialog-shell';
import { FormDialog } from '@/components/form-dialog';
import { TextField } from '@/components/form/fields';
import { MyShiftDocument } from '@/features/shifts/documents';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { formatMoney } from '@/lib/money';
import { PAYMENT_LABELS } from '@/lib/payments';
import { formatPhone } from '@/lib/phone';
import { formatTime } from '@/lib/time';
import { refundSchema } from '@/lib/validation/sale';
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

function Row({ left, right, strong = false }: { left: string; right: string; strong?: boolean }) {
  return (
    <Flex justifyContent="space-between" gap="4" fontWeight={strong ? 'bold' : 'normal'}>
      <Text>{left}</Text>
      <Text flexShrink={0}>{right}</Text>
    </Flex>
  );
}

/** What was sold and how it was paid: the body of the receipt and of the sale details. */
export function SaleDetails({ sale, change }: { sale: Sale; change?: number | null }) {
  return (
    <Stack gap="3" data-testid="sale-details">
      <Text fontSize="sm" color="fg.muted">
        {formatTime(sale.createdAt)} · {sale.cashierName}
        {sale.customer && ` · ${sale.customer.name} (${formatPhone(sale.customer.phone)})`}
      </Text>
      <Stack gap="2">
        {sale.lines.map((line) => (
          <Box key={line.sku}>
            <Row left={`${line.quantity} × ${line.productName} · ${line.colour} · ${line.size}`} right={formatMoney(line.lineTotal)} />
            {line.quantity > 1 && (
              <Text fontSize="xs" color="fg.muted">
                {formatMoney(line.unitPrice)} each
              </Text>
            )}
          </Box>
        ))}
      </Stack>
      <Separator />
      <Row left="Total" right={formatMoney(sale.total)} strong />
      {sale.payments.map((payment, index) => (
        <Row
          key={index}
          left={`${PAYMENT_LABELS[payment.method]}${payment.reference ? ` (${payment.reference})` : ''}`}
          right={formatMoney(payment.amount)}
        />
      ))}
      {change != null && change > 0 && <Row left="Change given" right={formatMoney(change)} strong />}
      {sale.refund && (
        <Box background="red.subtle" color="red.fg" borderRadius="xl" padding="3" fontSize="sm">
          Refunded by {sale.refund.actorName} on {formatTime(sale.refund.refundedAt)}: {sale.refund.reason}
        </Box>
      )}
    </Stack>
  );
}

/** A sold sale's details; Owner and Manager can refund it from here. */
export function SaleDialog({ sale, canRefund, onClose }: { sale: Sale; canRefund: boolean; onClose: () => void }) {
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
          onRefunded={onClose}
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
    const parsed = refundSchema.safeParse({ reason });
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
