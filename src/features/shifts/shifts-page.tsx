'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { CalendarClock, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { ListRow } from '@/components/list-row';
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
      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0">
          <CursorPages key={status} renderPage={(slot) => <ShiftsChunk status={status} slot={slot} onClose={setClosing} />} />
        </Stack>
      </Card.Root>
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
    <ListRow data-testid="shift-row">
      <Flex justifyContent="space-between" gap="3" flexWrap="wrap" alignItems="center">
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2" flexWrap="wrap">
            <Text fontWeight="semibold">{shift.userName}</Text>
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
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {dates.time(shift.openedAt)}
            {shift.closedAt && ` – ${dates.time(shift.closedAt)}`} ·{' '}
            {t(shift.salesCount === 1 ? 'common.saleOne' : 'common.saleMany', { count: shift.salesCount })}
          </Text>
          {shift.note && (
            <Text fontSize="sm" color="fg.muted">
              {shift.note}
            </Text>
          )}
        </Stack>
        <HStack gap="4">
          <Stack gap="0" alignItems="flex-end">
            <Text fontSize="xs" color="fg.muted">
              {open ? t('shifts.expectedNow') : t('shifts.expectedCounted')}
            </Text>
            <Text fontWeight="semibold">
              {formatMoney(shift.expectedCash)}
              {shift.countedCash !== null && ` · ${formatMoney(shift.countedCash)}`}
            </Text>
          </Stack>
          {open && (
            <Button size="xs" variant="outline" onClick={onClose} aria-label={t('shifts.closeName', { name: shift.userName })}>
              <LockKeyhole />
              {t('common.close')}
            </Button>
          )}
        </HStack>
      </Flex>
    </ListRow>
  );
}
