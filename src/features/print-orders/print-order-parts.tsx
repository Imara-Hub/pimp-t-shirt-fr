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
import { useDates, useT } from '@/lib/i18n/i18n';
import { toPayments, type PaymentRow } from '@/lib/payments';
import { useRequestId } from '@/lib/use-request-id';
import { formatPhone } from '@/lib/phone';
import { reasonSchema } from '@/lib/validation/reason';
import {
  AddPrintOrderPaymentDocument,
  CancelPrintOrderDocument,
  CollectPrintOrderDocument,
  PrintOrderFieldsFragment,
} from './documents';
import { lineLabel, paymentProblem, placementsLabel, type PrintOrder } from './print-order';
import { notifySaved } from '@/components/toaster';

/** Collected or Cancelled, or where an open order is in the workshop (with Overdue, Rush and Uncollected). */
export function PrintOrderBadges({ order }: { order: PrintOrder }) {
  if (order.status !== 'OPEN') return <OrderStatusBadge order={order} />;
  return (
    <HStack gap="1.5" flexWrap="wrap">
      <StageBadges stage={order.stage} overdue={order.overdue} rush={order.rush} />
      {order.uncollected && <OrderStatusBadge order={order} />}
    </HStack>
  );
}

/** Collected, cancelled, ready but not collected in time, or simply open. */
export function OrderStatusBadge({ order }: { order: PrintOrder }) {
  const t = useT();
  if (order.status === 'COLLECTED') {
    return (
      <Badge colorPalette="green" variant="subtle">
        {t('orders.collected')}
      </Badge>
    );
  }
  if (order.status === 'CANCELLED') {
    return (
      <Badge colorPalette="red" variant="subtle">
        {t('orders.cancelled')}
      </Badge>
    );
  }
  if (order.uncollected) {
    return (
      <Badge colorPalette="orange" variant="solid">
        {t('orders.uncollected')}
      </Badge>
    );
  }
  return <Badge variant="subtle">{t('orders.open')}</Badge>;
}

/** The customer's design link and the order notes, when there are any. */
export function DesignAndNotes({ designUrl, notes }: { designUrl?: string | null; notes?: string | null }) {
  const t = useT();
  return (
    <>
      {designUrl && (
        <Link href={designUrl} target="_blank" rel="noreferrer" color="brand.fg" fontSize="sm">
          {t('orders.openDesign')}
        </Link>
      )}
      {notes && <Text fontSize="sm">{notes}</Text>}
    </>
  );
}

/** Everything about an order: who, what, the prints, the money. The body of the receipt and of the order dialog. */
export function PrintOrderDetails({ order }: { order: PrintOrder }) {
  const t = useT();
  const dates = useDates();
  return (
    <Stack gap="3" data-testid="print-order-details">
      <Text fontSize="sm" color="fg.muted">
        {order.customer.name} ({formatPhone(order.customer.phone)}) · {t('common.due', { date: dates.date(order.dueDate) })}
      </Text>
      <Box>
        <Text fontWeight="semibold">
          {order.productName} · {order.colour}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {placementsLabel(t, order.placements)}
        </Text>
      </Box>
      <DesignAndNotes designUrl={order.designUrl} notes={order.notes} />
      <Stack gap="2">
        {order.lines.map((line, index) => (
          <AmountRow key={index} left={lineLabel(t, line)} right={formatMoney(line.lineTotal)} />
        ))}
      </Stack>
      <Separator />
      <AmountRow left={t('common.total')} right={formatMoney(order.total)} strong />
      {order.payments.map((payment, index) => (
        <AmountRow
          key={index}
          left={`${t(`payment.${payment.method}`)}${payment.reference ? ` (${payment.reference})` : ''} · ${dates.date(payment.paidAt)}`}
          right={formatMoney(payment.amount)}
        />
      ))}
      {order.status === 'OPEN' && (
        <AmountRow left={order.balance === 0 ? t('orders.paidInFull') : t('orders.balance')} right={formatMoney(order.balance)} strong />
      )}
      {order.collected && (
        <Box background="green.subtle" color="green.fg" borderRadius="xl" padding="3" fontSize="sm">
          {t('orders.collectedOn', { date: dates.time(order.collected.at), name: order.collected.actorName })}
        </Box>
      )}
      {order.cancellation && (
        <Box background="red.subtle" color="red.fg" borderRadius="xl" padding="3" fontSize="sm">
          {t('orders.cancelledBy', {
            name: order.cancellation.actorName,
            date: dates.time(order.cancellation.cancelledAt),
            reason: order.cancellation.reason,
          })}
          {order.cancellation.refunds.length > 0 &&
            t('orders.paidBack', {
              refunds: order.cancellation.refunds
                .map((refund) => `${formatMoney(refund.amount)} ${t(`payment.${refund.method}`)}`)
                .join(', '),
            })}
        </Box>
      )}
    </Stack>
  );
}

type Action = 'pay' | 'collect' | 'cancel' | null;

/**
 * An order's details. For the Cashier, Add payment while there is a balance and Hand over once ready; for Owner and
 * Manager, Cancel until printing starts.
 */
export function PrintOrderDialog({
  order: opened,
  canCancel,
  takesPayment,
  onClose,
}: {
  order: PrintOrder;
  canCancel: boolean;
  takesPayment: boolean;
  onClose: () => void;
}) {
  const [action, setAction] = useState<Action>(null);
  // The order as it is now in the cache, so a payment taken here shows straight away.
  const live = useFragment({ fragment: PrintOrderFieldsFragment, from: { __typename: 'PrintOrder', id: opened.id } });
  const order = live.complete ? live.data : opened;
  const open = order.status === 'OPEN';
  const t = useT();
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
                {t('orders.cancel')}
              </Button>
            )}
            {takesPayment && open && order.stage === 'READY' && (
              <Button variant="outline" colorPalette="green" onClick={() => setAction('collect')}>
                <PackageCheck />
                {t('orders.collect')}
              </Button>
            )}
            {takesPayment && open && order.balance > 0 && (
              <Button variant="outline" onClick={() => setAction('pay')}>
                <CircleDollarSign />
                {t('orders.addPayment')}
              </Button>
            )}
            <Button onClick={onClose}>{t('common.done')}</Button>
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
  const t = useT();
  const payments = toPayments(rows, null);
  const problem = paymentProblem(t, payments, { min: 1, max: order.balance });

  async function submit() {
    if (problem) return;
    const input = { clientRequestId: requestId.for({ order: order.id, payments }), payments };
    if (await errors.attempt(() => pay({ variables: { id: order.id, input } }))) {
      notifySaved(t('toast.paymentTaken', { number: order.number }));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('orders.payTitle', { number: order.number })}
      description={t('orders.payHint', { amount: formatMoney(order.balance) })}
      submitLabel={t('orders.takePayment')}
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
  const t = useT();
  const payments = owing ? toPayments(rows, null) : [];
  const problem = owing ? paymentProblem(t, payments, { min: order.balance, max: order.balance }) : null;

  async function submit() {
    if (problem) return;
    if (await errors.attempt(() => collect({ variables: { id: order.id, input: { payments } } }))) {
      notifySaved(t('toast.collected', { number: order.number }));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('orders.handOverTitle', { number: order.number })}
      description={
        owing
          ? t('orders.handOverOwing', { amount: formatMoney(order.balance) })
          : t(order.shirtCount === 1 ? 'orders.handOverPaidOne' : 'orders.handOverPaidMany', {
              count: order.shirtCount,
              name: order.customer.name,
            })
      }
      submitLabel={owing ? t('orders.payAndHandOver') : t('orders.handOver')}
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
  const [cancel, { loading }] = useMutation(CancelPrintOrderDocument);
  const t = useT();

  async function submit() {
    const parsed = reasonSchema.safeParse({ reason });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => cancel({ variables: { id: order.id, input: parsed.data } }))) {
      notifySaved(t('toast.cancelled', { number: order.number }));
      onCancelled();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('orders.cancelTitle', { number: order.number })}
      description={
        order.paid > 0 ? t('orders.cancelPaid', { amount: formatMoney(order.paid) }) : t('orders.cancelUnpaid')
      }
      submitLabel={t('orders.cancel')}
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <TextField
        label={t('common.why')}
        name="reason"
        placeholder={t('orders.whyExample')}
        value={reason}
        onChange={setReason}
        error={errors.fieldErrors.reason}
      />
    </FormDialog>
  );
}
