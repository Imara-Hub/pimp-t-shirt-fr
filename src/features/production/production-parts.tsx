'use client';

import { useFragment, useMutation } from '@apollo/client/react';
import { Box, Button, Card, Separator, Stack, Text } from '@chakra-ui/react';
import { ArrowRight, RotateCcw, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { ViewDialog } from '@/components/dialog-shell';
import { ErrorAlert } from '@/components/error-alert';
import { FormDialog } from '@/components/form-dialog';
import { CountField, SelectField, TextField } from '@/components/form/fields';
import { placementsLabel, sheetsLabel } from '@/features/print-orders/print-order';
import { DesignAndNotes } from '@/features/print-orders/print-order-parts';
import { LowStockDocument, StockDocument } from '@/features/stock/documents';
import type { PrintJobFieldsFragment, PrintStage } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { useDates, useMessage, useT } from '@/lib/i18n/i18n';
import { misprintSchema } from '@/lib/validation/production';
import { reasonSchema } from '@/lib/validation/reason';
import { LogSpoilageDocument, MovePrintJobDocument, PrintJobFieldsFragment as JobFragment, PrintJobsDocument } from './documents';
import { StageBadges } from './stage-badges';
import { canLogMisprint, NEXT_STAGE, sizesLabel } from './stages';
import { notifySaved } from '@/components/toaster';

export type PrintJob = PrintJobFieldsFragment;

/** Moves a job to a stage, keeping the error of the last try to show beside the button. */
function useMoveJob(job: PrintJob) {
  // The board is refetched too: a move can take a job out of the overdue filter.
  const [move, { loading }] = useMutation(MovePrintJobDocument, { refetchQueries: [PrintJobsDocument] });
  const [error, setError] = useState<string | null>(null);
  return {
    loading,
    error,
    async to(stage: PrintStage, note?: string) {
      setError(null);
      try {
        await move({ variables: { id: job.id, input: { stage, note: note ?? null } } });
        return true;
      } catch (caught) {
        setError(readGraphQLError(caught).message);
        return false;
      }
    },
  };
}

/** The button that moves a job on: Start printing, Printed or Passed check. */
function NextMoveButton({ job, move, size }: { job: PrintJob; move: ReturnType<typeof useMoveJob>; size?: 'sm' }) {
  const t = useT();
  const { stage } = job;
  if (stage === 'READY') return null;
  return (
    <Button size={size} loading={move.loading} onClick={() => void move.to(NEXT_STAGE[stage])} fontWeight="bold">
      {t(`move.${stage}`)}
      <ArrowRight />
    </Button>
  );
}

/** What to print and for whom. */
function JobSummary({ job }: { job: PrintJob }) {
  const t = useT();
  const dates = useDates();
  return (
    <Stack gap="0.5" fontSize="sm">
      <Text fontWeight="medium">{job.customerName}</Text>
      <Text color="fg.muted">
        {job.productName} · {job.colour}
      </Text>
      <Text>{sizesLabel(job.sizes)}</Text>
      <Text>
        {placementsLabel(t, job.placements)}
        {job.sheets > 0 && ` · ${sheetsLabel(t, job.sheets)}`}
      </Text>
      <Text color={job.overdue ? 'red.fg' : 'fg.muted'}>{t('common.due', { date: dates.date(job.dueDate) })}</Text>
    </Stack>
  );
}

/** A job on the board: open it for the details, or move it on from here. */
export function JobCard({ job, onOpen }: { job: PrintJob; onOpen: () => void }) {
  const move = useMoveJob(job);
  const t = useT();
  const translated = useMessage();
  return (
    <Card.Root borderRadius="xl" borderWidth="1px" borderColor="border.muted" data-testid="job-card">
      <Card.Body padding="4" gap="3">
        <Box
          as="button"
          textAlign="start"
          cursor="pointer"
          onClick={onOpen}
          aria-label={t('common.openNumber', { number: job.number })}
          _hover={{ '& .job-number': { color: 'brand.fg' } }}
        >
          <Stack gap="2">
            <Text className="job-number" fontWeight="bold">
              {job.number}
            </Text>
            <StageBadges stage={job.stage} overdue={job.overdue} rush={job.rush} />
            <JobSummary job={job} />
          </Stack>
        </Box>
        <NextMoveButton job={job} move={move} size="sm" />
        {move.error && (
          <Text fontSize="sm" color="red.fg">
            {translated(move.error)}
          </Text>
        )}
      </Card.Body>
    </Card.Root>
  );
}

type Action = 'misprint' | 'reprint' | null;

/** A job's full details and history, with the moves and the misprint button. */
export function JobDialog({ job: opened, showCost, onClose }: { job: PrintJob; showCost: boolean; onClose: () => void }) {
  const [action, setAction] = useState<Action>(null);
  // The job as it is now in the cache, so a move or misprint made here shows straight away.
  const live = useFragment({ fragment: JobFragment, from: { __typename: 'PrintJob', id: opened.id } });
  const job = live.complete ? live.data : opened;
  const move = useMoveJob(job);
  const t = useT();
  const dates = useDates();
  return (
    <>
      <ViewDialog
        title={job.number}
        onClose={onClose}
        footer={
          <>
            {canLogMisprint(job.stage) && (
              <Button variant="outline" colorPalette="red" onClick={() => setAction('misprint')}>
                <TriangleAlert />
                {t('production.misprint')}
              </Button>
            )}
            {job.stage === 'QUALITY_CHECK' && (
              <Button variant="outline" onClick={() => setAction('reprint')}>
                <RotateCcw />
                {t('production.reprint')}
              </Button>
            )}
            <NextMoveButton job={job} move={move} />
            <Button variant="outline" onClick={onClose}>
              {t('common.done')}
            </Button>
          </>
        }
      >
        <ErrorAlert message={move.error} />
        <StageBadges stage={job.stage} overdue={job.overdue} rush={job.rush} />
        <JobSummary job={job} />
        <DesignAndNotes designUrl={job.designUrl} notes={job.notes} />
        <Separator />
        <Stack gap="1.5" fontSize="sm" data-testid="job-history">
          <Text fontWeight="semibold">{t('production.history')}</Text>
          {job.history.map((event, index) => (
            <Text key={index} color="fg.muted">
              {t(`stage.${event.stage}`)} · {event.actorName} · {dates.time(event.at)}
              {event.note && `: ${event.note}`}
            </Text>
          ))}
        </Stack>
        {job.misprints.length > 0 && (
          <Stack gap="1.5" fontSize="sm" data-testid="job-misprints">
            <Text fontWeight="semibold">{t('production.misprints')}</Text>
            {job.misprints.map((misprint, index) => (
              <Text key={index} color="red.fg">
                {misprint.quantity} {misprint.size} · {misprint.reason} · {misprint.actorName}
                {showCost && misprint.wasteCost != null && ` · ${t('production.lost', { amount: formatMoney(misprint.wasteCost) })}`}
              </Text>
            ))}
          </Stack>
        )}
      </ViewDialog>
      {action === 'misprint' && <MisprintDialog job={job} onClose={() => setAction(null)} />}
      {action === 'reprint' && <ReprintDialog job={job} onClose={() => setAction(null)} />}
    </>
  );
}

const REPRINT_FIELDS = ['reason'] as const;

/** A failed quality check: back to printing, saying why. */
function ReprintDialog({ job, onClose }: { job: PrintJob; onClose: () => void }) {
  const move = useMoveJob(job);
  const [reason, setReason] = useState('');
  const errors = useFormErrors(REPRINT_FIELDS);
  const t = useT();

  async function submit() {
    const parsed = reasonSchema.safeParse({ reason });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await move.to('PRINTING', parsed.data.reason)) onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('production.reprintTitle', { number: job.number })}
      description={t('production.reprintHint')}
      submitLabel={t('production.reprintSubmit')}
      loading={move.loading}
      formError={move.error}
      onSubmit={submit}
    >
      <TextField
        label={t('production.whatWasWrong')}
        name="reason"
        placeholder={t('production.whatWasWrongExample')}
        value={reason}
        onChange={setReason}
        error={errors.fieldErrors.reason}
      />
    </FormDialog>
  );
}

const MISPRINT_FIELDS = ['size', 'quantity', 'reason'] as const;

/** Shirts ruined in printing: written off and replaced from the shelf. */
function MisprintDialog({ job, onClose }: { job: PrintJob; onClose: () => void }) {
  const [values, setValues] = useState({ size: job.sizes[0]?.size ?? '', quantity: '1', reason: '' });
  const errors = useFormErrors(MISPRINT_FIELDS);
  // Replacement shirts come off the shelf: the stock list and the low-stock bell are fetched again.
  const [logSpoilage, { loading }] = useMutation(LogSpoilageDocument, { refetchQueries: [StockDocument, LowStockDocument] });
  const t = useT();
  const set = (field: keyof typeof values) => (value: string) => setValues((current) => ({ ...current, [field]: value }));

  async function submit() {
    const parsed = misprintSchema(job.sizes).safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => logSpoilage({ variables: { id: job.id, input: parsed.data } }))) {
      notifySaved(t('toast.misprint'));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('production.misprintTitle', { number: job.number })}
      description={t('production.misprintHint')}
      submitLabel={t('production.misprintSubmit')}
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <SelectField
        label={t('production.size')}
        value={values.size}
        onChange={set('size')}
        error={errors.fieldErrors.size}
        options={job.sizes.map((line) => ({ value: line.size, label: t('production.sizeOnOrder', { size: line.size, count: line.quantity }) }))}
      />
      <CountField label={t('production.howMany')} value={values.quantity} onChange={set('quantity')} error={errors.fieldErrors.quantity} />
      <TextField
        label={t('production.whatWentWrong')}
        name="reason"
        placeholder={t('production.whatWentWrongExample')}
        value={values.reason}
        onChange={set('reason')}
        error={errors.fieldErrors.reason}
      />
    </FormDialog>
  );
}
