'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Table } from '@chakra-ui/react';
import { CalendarClock, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { DataTable, NoWrapCell } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { PageHeader } from '@/components/page-header';
import type { ShiftStatus } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import { ShiftsDocument } from './documents';
import { DifferenceBadge } from './difference-badge';
import type { Shift } from './shift';
import { CloseShiftDialog } from './shift-parts';

const PAGE_SIZE = 50;

const STATUSES = ['OPEN', 'CLOSED'] as const satisfies readonly ShiftStatus[];

export function ShiftsPage() {
  const [status, setStatus] = useState<ShiftStatus | ''>('');
  const [closing, setClosing] = useState<Shift | null>(null);
  const t = useT();

  return (
    <>
      <PageHeader title={t('nav.shifts')} description={t('shifts.description')} />
      <Box marginBottom="4">
        <FilterSelect
          label={t('common.status')}
          allLabel={t('shifts.all')}
          value={status}
          options={STATUSES.map((value) => ({ value, label: t(`shifts.${value}`) }))}
          onChange={setStatus}
        />
      </Box>
      <DataTable
        columns={[
          { label: t('col.cashier') },
          { label: t('col.opened') },
          { label: t('col.closed') },
          { label: t('col.sales'), numeric: true },
          { label: t('col.expected'), numeric: true },
          { label: t('col.counted'), numeric: true },
          { label: t('col.overShort') },
          { label: t('common.note') },
          { label: '' },
        ]}
      >
        <CursorPages key={status} renderPage={(slot) => <ShiftsChunk status={status} slot={slot} onClose={setClosing} />} />
      </DataTable>
      {closing && <CloseShiftDialog shift={closing} onClose={() => setClosing(null)} />}
    </>
  );
}

function ShiftsChunk({ status, slot, onClose }: { status: ShiftStatus | ''; slot: PageSlot; onClose: (shift: Shift) => void }) {
  const { data, error } = useQuery(ShiftsDocument, {
    variables: { filter: { status: status || null }, first: PAGE_SIZE, after: slot.after },
    fetchPolicy: 'network-only',
  });
  const t = useT();
  return (
    <PageItems
      page={data?.shifts}
      error={error}
      slot={slot}
      empty={<EmptyNotice icon={CalendarClock} title={t('shifts.empty')} />}
      renderItem={(shift) => <ShiftRow shift={shift} onClose={() => onClose(shift)} />}
    />
  );
}

function ShiftRow({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const open = shift.status === 'OPEN';
  const t = useT();
  const dates = useDates();
  return (
    <Table.Row data-testid="shift-row">
      <Table.Cell fontWeight="semibold">{shift.userName}</Table.Cell>
      <NoWrapCell>{dates.time(shift.openedAt)}</NoWrapCell>
      <NoWrapCell>{shift.closedAt && dates.time(shift.closedAt)}</NoWrapCell>
      <NoWrapCell textAlign="end">{shift.salesCount}</NoWrapCell>
      <NoWrapCell textAlign="end">{formatMoney(shift.expectedCash)}</NoWrapCell>
      <NoWrapCell textAlign="end">{shift.countedCash !== null && formatMoney(shift.countedCash)}</NoWrapCell>
      <Table.Cell>
        {open ? (
          <Badge colorPalette="green" variant="subtle">
            {t('shifts.OPEN')}
          </Badge>
        ) : shift.cashDifference === null ? (
          <Badge colorPalette="gray" variant="subtle">
            {t('shifts.notCounted')}
          </Badge>
        ) : (
          <DifferenceBadge difference={shift.cashDifference} />
        )}
      </Table.Cell>
      <Table.Cell color="fg.muted" minWidth="40">
        {shift.note}
      </Table.Cell>
      <Table.Cell textAlign="end">
        {open && (
          <Button size="xs" variant="outline" onClick={onClose} aria-label={t('shifts.closeName', { name: shift.userName })}>
            <LockKeyhole />
            {t('common.close')}
          </Button>
        )}
      </Table.Cell>
    </Table.Row>
  );
}
