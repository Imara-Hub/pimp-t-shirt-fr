'use client';

import { useApolloClient, useFragment } from '@apollo/client/react';
import { Button, Card, Stack } from '@chakra-ui/react';
import { useState } from 'react';
import { CursorPages } from '@/components/cursor-pages';
import { ViewDialog } from '@/components/dialog-shell';
import type { Sale } from '@/features/sales/cart';
import { SaleDialog } from '@/features/sales/sale-parts';
import { SalesChunk } from '@/features/sales/sales-page';
import { formatMoney } from '@/lib/money';
import { StaffDocument, StaffFieldsFragment } from './documents';
import type { StaffMember } from './staff-dialogs';

/** "12 sales this month · TZS 216,000". */
export function monthSalesLabel(sales: { count: number; total: number }): string {
  return `${sales.count} ${sales.count === 1 ? 'sale' : 'sales'} this month · ${formatMoney(sales.total)}`;
}

/** Everything one person sold at the till, newest first; open a sale for its receipt. */
export function StaffSalesDialog({ member: opened, onClose }: { member: StaffMember; onClose: () => void }) {
  // The person as they are now in the cache, so the month figures update after a refund.
  const live = useFragment({ fragment: StaffFieldsFragment, from: { __typename: 'User', id: opened.id } });
  const member = live.complete ? live.data : opened;
  const [open, setOpen] = useState<Sale | null>(null);
  const client = useApolloClient();
  return (
    <>
      <ViewDialog
        title={`Sales by ${member.name}`}
        description={member.salesThisMonth ? monthSalesLabel(member.salesThisMonth) : undefined}
        onClose={onClose}
        footer={<Button onClick={onClose}>Done</Button>}
      >
        <Card.Root borderRadius="xl" borderWidth="1px" borderColor="border.muted" overflow="hidden">
          <Stack gap="0">
            <CursorPages
              renderPage={(slot) => <SalesChunk filter={{ cashierId: member.id }} slot={slot} onOpen={setOpen} />}
            />
          </Stack>
        </Card.Root>
      </ViewDialog>
      {open && (
        <SaleDialog
          sale={open}
          canRefund
          onClose={() => setOpen(null)}
          // A refund takes the sale out of this month's figures on the Staff page.
          onRefunded={() => void client.refetchQueries({ include: [StaffDocument] })}
        />
      )}
    </>
  );
}
