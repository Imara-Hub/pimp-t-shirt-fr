'use client';

import { useFragment, useMutation } from '@apollo/client/react';
import { Badge, Box, Button, HStack, Link, Separator, Stack, Text } from '@chakra-ui/react';
import { CircleDollarSign, PackageCheck, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { AmountRow } from '@/components/amount-row';
import { ViewDialog } from '@/components/dialog-shell';
import { FormDialog } from '@/components/form-dialog';
import { TextField } from '@/components/form/fields';
import { PaymentRows } from '@/components/payment-rows';
import { StageBadges } from '@/features/production/stage-badges';
import { MyShiftDocument } from '@/features/shifts/documents';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { formatMoney } from '@/lib/money';
import { PAYMENT_LABELS, toPayments, type PaymentRow } from '@/lib/payments';
import { useRequestId } from '@/lib/use-request-id';
import { formatPhone } from '@/lib/phone';
import { formatDate, formatTime } from '@/lib/time';
import { reasonSchema } from '@/lib/validation/reason';
import {
  AddPrintOrderPaymentDocument,
  CancelPrintOrderDocument,
  CollectPrintOrderDocument,
  PrintOrderFieldsFragment,
} from './documents';
import { lineLabel, paymentProblem, placementsLabel, type PrintOrder } from './print-order';

/** Collected or Cancelled, or where an open order is in the workshop (with Overdue, Rush and Uncollected). */
export function PrintOrderBadges({ order }: { order: PrintOrder }) {
  if (order.status !== 'OPEN') {
    return (
      <Badge colorPalette={order.status === 'COLLECTED' ? 'green' : 'red'} variant="subtle">
        {order.status === 'COLLECTED' ? 'Collected' : 'Cancelled'}
      </Badge>
    );
  }
  return (
    <HStack gap="1.5" flexWrap="wrap">
      <StageBadges stage={order.stage} overdue={order.overdue} rush={order.rush} />
      {order.uncollected && (
        <Badge colorPalette="orange" variant="solid">
          Uncollected
        </Badge>
      )}
    </HStack>
  );
}

/** The customer's design link and the order notes, when there are any. */
export function DesignAndNotes({ designUrl, notes }: { designUrl?: string | null; notes?: string | null }) {
  return (
    <>
      {designUrl && (
        <Link href={designUrl} target="_blank" rel="noreferrer" color="brand.fg" fontSize="sm">
          Open the design
        </Link>
      )}
      {notes && <Text fontSize="sm">{notes}</Text>}
    </>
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
      <DesignAndNotes designUrl={order.designUrl} notes={order.notes} />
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
      {order.collected && (
        <Box background="green.subtle" color="green.fg" borderRadius="xl" padding="3" fontSize="sm">
          Collected on {formatTime(order.collected.at)}, handed over by {order.collected.actorName}.
        </Box>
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

type Action = 'pay' | 'collect' | 'cancel' | null;

/** An order's details, with Add payment while there is a balance and, for Owner and Manager, Cancel until printing starts. */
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
            {canCancel && open && order.stage === 'WAITING' && (
              <Button variant="outline" colorPalette="red" onClick={() => setAction('cancel')}>
                <Undo2 />
                Cancel order
              </Button>
            )}
            {open && order.stage === 'READY' && (
              <Button variant="outline" colorPalette="green" onClick={() => setAction('collect')}>
                <PackageCheck />
                Collect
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
      {action === 'collect' && <CollectDialog order={order} onClose={() => setAction(null)} />}
      {action === 'cancel' && <CancelDialog order={order} onClose={() => setAction(null)} onCancelled={onClose} />}
    </>
  );
}

const PAY_FIELDS = ['payments'] as const;

/** One cash row for what is left to pay: the usual way a balance is settled. */
const balanceRows = (balance: number): PaymentRow[] => [{ method: 'CASH', amount: String(balance), reference: '' }];

function AddPaymentDialog({ order, onClose }: { order: PrintOrder; onClose: () => void }) {
  const [rows, setRows] = useState<PaymentRow[]>(() => balanceRows(order.balance));
  const errors = useFormErrors(PAY_FIELDS);
  const [pay, { loading }] = useMutation(AddPrintOrderPaymentDocument, { refetchQueries: [MyShiftDocument] });
  // Pressing again after a lost answer sends the same id, so the customer is not charged twice.
  const requestId = useRequestId();
  const payments = toPayments(rows, null);
  const problem = paymentProblem(payments, { min: 1, max: order.balance });

  async function submit() {
    if (problem) return;
    const input = { clientRequestId: requestId.for({ order: order.id, payments }), payments };
    if (await errors.attempt(() => pay({ variables: { id: order.id, input } }))) onClose();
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

/** Hands a ready order over, taking whatever is left to pay first. */
function CollectDialog({ order, onClose }: { order: PrintOrder; onClose: () => void }) {
  const [rows, setRows] = useState<PaymentRow[]>(() => balanceRows(order.balance));
  const errors = useFormErrors(PAY_FIELDS);
  const [collect, { loading }] = useMutation(CollectPrintOrderDocument, { refetchQueries: [MyShiftDocument] });
  const owing = order.balance > 0;
  const payments = owing ? toPayments(rows, null) : [];
  const problem = owing ? paymentProblem(payments, { min: order.balance, max: order.balance }) : null;

  async function submit() {
    if (problem) return;
    if (await errors.attempt(() => collect({ variables: { id: order.id, input: { payments } } }))) onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={`Hand over ${order.number}?`}
      description={
        owing
          ? `Take the ${formatMoney(order.balance)} left to pay first. It goes into your shift.`
          : `${order.shirtCount} ${order.shirtCount === 1 ? 'shirt' : 'shirts'} for ${order.customer.name}, paid in full.`
      }
      submitLabel={owing ? 'Take payment and hand over' : 'Hand over'}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      {owing && <PaymentRows rows={rows} onChange={setRows} error={errors.fieldErrors.payments ?? problem ?? undefined} />}
    </FormDialog>
  );
}

const CANCEL_FIELDS = ['reason'] as const;

function CancelDialog({ order, onClose, onCancelled }: { order: PrintOrder; onClose: () => void; onCancelled: () => void }) {
  const [reason, setReason] = useState('');
  const errors = useFormErrors(CANCEL_FIELDS);
  const [cancel, { loading }] = useMutation(CancelPrintOrderDocument, { refetchQueries: [MyShiftDocument] });

  async function submit() {
    const parsed = reasonSchema.safeParse({ reason });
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
