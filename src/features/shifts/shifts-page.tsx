'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { CalendarClock, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, LoadMore, PagePending, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import type { ShiftStatus } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { formatTime } from '@/lib/time';
import { ShiftsDocument } from './documents';
import { differenceLabel, differencePalette, type Shift } from './shift';
import { CloseShiftDialog } from './shift-parts';

const PAGE_SIZE = 50;

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'CLOSED', label: 'Closed' },
] as const satisfies readonly { value: ShiftStatus; label: string }[];

export function ShiftsPage() {
  const [status, setStatus] = useState<ShiftStatus | ''>('');
  const [closing, setClosing] = useState<Shift | null>(null);

  return (
    <>
      <PageHeader title="Shifts" description="Every shift at the till, newest first, with how the counted cash compared." />
      <Box marginBottom="4">
        <FilterSelect label="Status" allLabel="All shifts" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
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
  if (!data) return <PagePending error={error} />;
  const { items, nextCursor } = data.shifts;
  if (items.length === 0 && slot.after === null) {
    return (
      <EmptyNotice
        icon={CalendarClock}
        title='No shifts yet'
      />
    );
  }
  return (
    <>
      {items.map((shift) => (
        <ShiftRow key={shift.id} shift={shift} onClose={() => onClose(shift)} />
      ))}
      <LoadMore slot={slot} nextCursor={nextCursor} />
    </>
  );
}

function ShiftRow({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const open = shift.status === 'OPEN';
  return (
    <ListRow data-testid="shift-row">
      <Flex justifyContent="space-between" gap="3" flexWrap="wrap" alignItems="center">
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2" flexWrap="wrap">
            <Text fontWeight="semibold">{shift.userName}</Text>
            {open ? (
              <Badge colorPalette="green" variant="subtle">
                Open
              </Badge>
            ) : (
              shift.cashDifference !== null && (
                <Badge colorPalette={differencePalette(shift.cashDifference)} variant="subtle">
                  {differenceLabel(shift.cashDifference)}
                </Badge>
              )
            )}
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {formatTime(shift.openedAt)}
            {shift.closedAt && ` – ${formatTime(shift.closedAt)}`} · {shift.salesCount} {shift.salesCount === 1 ? 'sale' : 'sales'}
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
              {open ? 'Cash expected now' : 'Expected · counted'}
            </Text>
            <Text fontWeight="semibold">
              {formatMoney(shift.expectedCash)}
              {shift.countedCash !== null && ` · ${formatMoney(shift.countedCash)}`}
            </Text>
          </Stack>
          {open && (
            <Button size="xs" variant="outline" onClick={onClose} aria-label={`Close ${shift.userName}'s shift`}>
              <LockKeyhole />
              Close
            </Button>
          )}
        </HStack>
      </Flex>
    </ListRow>
  );
}
