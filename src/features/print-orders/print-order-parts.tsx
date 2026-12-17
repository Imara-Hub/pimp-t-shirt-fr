'use client';

import { useFragment, useMutation } from '@apollo/client/react';
import { Badge, Box, Button, HStack, Link, Separator, Stack, Text } from '@chakra-ui/react';
import { CircleDollarSign, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { AmountRow } from '@/components/amount-row';
import { ViewDialog } from '@/components/dialog-shell';
import { FormDialog } from '@/components/form-dialog';
import { TextField } from '@/components/form/fields';
import { PaymentRows } from '@/components/payment-rows';
import { MyShiftDocument } from '@/features/shifts/documents';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { formatMoney } from '@/lib/money';
import { PAYMENT_LABELS, toPayments, type PaymentRow } from '@/lib/payments';
import { formatPhone } from '@/lib/phone';
import { formatDate, formatTime } from '@/lib/time';
import { refundSchema } from '@/lib/validation/sale';
import { AddPrintOrderPaymentDocument, CancelPrintOrderDocument, PrintOrderFieldsFragment } from './documents';
import { lineLabel, paymentProblem, placementsLabel, type PrintOrder } from './print-order';

/** Open or Cancelled, plus Rush when it is. */
export function PrintOrderBadges({ order }: { order: PrintOrder }) {
  return (
    <HStack gap="1.5">
      {order.status === 'CANCELLED' ? (
        <Badge colorPalette="red" variant="subtle">
          Cancelled
        </Badge>
      ) : (
        <Badge colorPalette="blue" variant="subtle">
          Open
        </Badge>
      )}
      {order.rush && (
        <Badge colorPalette="orange" variant="subtle">
          Rush
        </Badge>
      )}
    </HStack>
  );
}

/** Everything about an order: who, what, the prints, the money. The body of the receipt and of the order dialog. */
export function PrintOrderDetails({ order }: { order: PrintOrder }) {
  return (
    <Stack gap="3" data-testid="print-order-details">
      <Text fontSize="sm" color="fg.muted">
        {order.customer.name} ({formatPhone(order.customer.phone)}) · Due {formatDate(order.dueDate)}
      </Text>
      <Box>
        <Text fontWeight="semibold">
          {order.productName} · {order.colour}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {placementsLabel(order.placements)}
        </Text>
      </Box>
      {order.designUrl && (
        <Link href={order.designUrl} target="_blank" rel="noreferrer" color="brand.fg" fontSize="sm">
          Open the design
        </Link>
      )}
      {order.notes && <Text fontSize="sm">{order.notes}</Text>}
      <Stack gap="2">
        {order.lines.map((line, index) => (
          <AmountRow key={index} left={lineLabel(line)} right={formatMoney(line.lineTotal)} />
        ))}
      </Stack>
      <Separator />
      <AmountRow left="Total" right={formatMoney(order.total)} strong />
      {order.payments.map((payment, index) => (
        <AmountRow
          key={index}
          left={`${PAYMENT_LABELS[payment.method]}${payment.reference ? ` (${payment.reference})` : ''} · ${formatDate(payment.paidAt)}`}
          right={formatMoney(payment.amount)}
        />
      ))}
      {order.status === 'OPEN' && (
        <AmountRow left={order.balance === 0 ? 'Paid in full' : 'Balance to pay'} right={formatMoney(order.balance)} strong />
      )}
      {order.cancellation && (
        <Box background="red.subtle" color="red.fg" borderRadius="xl" padding="3" fontSize="sm">
          Cancelled by {order.cancellation.actorName} on {formatTime(order.cancellation.cancelledAt)}: {order.cancellation.reason}
          {order.cancellation.refunds.length > 0 &&
            `. Paid back ${order.cancellation.refunds
              .map((refund) => `${formatMoney(refund.amount)} ${PAYMENT_LABELS[refund.method]}`)
              .join(', ')}.`}
        </Box>
      )}
    </Stack>
  );
}

type Action = 'pay' | 'cancel' | null;

/** An order's details, with Add payment while there is a balance and, for Owner and Manager, Cancel. */
export function PrintOrderDialog({ order: opened, canCancel, onClose }: { order: PrintOrder; canCancel: boolean; onClose: () => void }) {
  const [action, setAction] = useState<Action>(null);
  // The order as it is now in the cache, so a payment taken here shows straight away.
  const live = useFragment({ fragment: PrintOrderFieldsFragment, from: { __typename: 'PrintOrder', id: opened.id } });
  const order = live.complete ? live.data : opened;
  const open = order.status === 'OPEN';
  return (
    <>
      <ViewDialog
        title={order.number}
        onClose={onClose}
        footer={
          <>
            {canCancel && open && (
              <Button variant="outline" colorPalette="red" onClick={() => setAction('cancel')}>
                <Undo2 />
                Cancel order
              </Button>
            )}
            {open && order.balance > 0 && (
              <Button variant="outline" onClick={() => setAction('pay')}>
                <CircleDollarSign />
                Add payment
              </Button>
            )}
            <Button onClick={onClose}>Done</Button>
          </>
        }
      >
        <PrintOrderBadges order={order} />
        <PrintOrderDetails order={order} />
      </ViewDialog>
      {action === 'pay' && <AddPaymentDialog order={order} onClose={() => setAction(null)} />}
      {action === 'cancel' && <CancelDialog order={order} onClose={() => setAction(null)} onCancelled={onClose} />}
    </>
  );
}

const PAY_FIELDS = ['payments'] as const;

function AddPaymentDialog({ order, onClose }: { order: PrintOrder; onClose: () => void }) {
  const [rows, setRows] = useState<PaymentRow[]>([{ method: 'CASH', amount: String(order.balance), reference: '' }]);
  const errors = useFormErrors(PAY_FIELDS);
  const [pay, { loading }] = useMutation(AddPrintOrderPaymentDocument, { refetchQueries: [MyShiftDocument] });
  const payments = toPayments(rows, null);
  const problem = paymentProblem(payments, { min: 1, max: order.balance });

  async function submit() {
    if (problem) return;
    if (await errors.attempt(() => pay({ variables: { id: order.id, input: { payments } } }))) onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={`Payment for ${order.number}`}
      description={`${formatMoney(order.balance)} is left to pay. It goes into your shift.`}
      submitLabel="Take payment"
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <PaymentRows rows={rows} onChange={setRows} error={errors.fieldErrors.payments ?? problem ?? undefined} />
    </FormDialog>
  );
}

const CANCEL_FIELDS = ['reason'] as const;

function CancelDialog({ order, onClose, onCancelled }: { order: PrintOrder; onClose: () => void; onCancelled: () => void }) {
  const [reason, setReason] = useState('');
  const errors = useFormErrors(CANCEL_FIELDS);
  const [cancel, { loading }] = useMutation(CancelPrintOrderDocument, { refetchQueries: [MyShiftDocument] });

  async function submit() {
    const parsed = refundSchema.safeParse({ reason });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => cancel({ variables: { id: order.id, input: parsed.data } }))) onCancelled();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={`Cancel ${order.number}?`}
      description={
        order.paid > 0
          ? `The shirts go back on the shelf and ${formatMoney(order.paid)} is paid back out of your shift.`
          : 'The shirts go back on the shelf.'
      }
      submitLabel="Cancel order"
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <TextField
        label="Why"
        name="reason"
        placeholder="e.g. Customer changed their mind"
        value={reason}
        onChange={setReason}
        error={errors.fieldErrors.reason}
      />
    </FormDialog>
  );
}
