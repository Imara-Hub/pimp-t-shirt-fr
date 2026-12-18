'use client';

import { useApolloClient, useFragment } from '@apollo/client/react';
import { Button, Card } from '@chakra-ui/react';
import { useState } from 'react';
import { CursorPages } from '@/components/cursor-pages';
import { TableView } from '@/components/data-table';
import { ViewDialog } from '@/components/dialog-shell';
import type { Sale } from '@/features/sales/cart';
import { SaleDialog } from '@/features/sales/sale-parts';
import { saleColumns, SalesChunk } from '@/features/sales/sales-page';
import { useT, type Translate } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { StaffDocument, StaffFieldsFragment } from './documents';
import type { StaffMember } from './staff-dialogs';

/** "12 sales this month · TZS 216,000". */
export function monthSalesLabel(t: Translate, sales: { count: number; total: number }): string {
  return t(sales.count === 1 ? 'staff.monthOne' : 'staff.monthMany', { count: sales.count, amount: formatMoney(sales.total) });
}

/** Everything one person sold at the till, newest first; open a sale for its receipt. */
export function StaffSalesDialog({ member: opened, onClose }: { member: StaffMember; onClose: () => void }) {
  // The person as they are now in the cache, so the month figures update after a refund.
  const live = useFragment({ fragment: StaffFieldsFragment, from: { __typename: 'User', id: opened.id } });
  const member = live.complete ? live.data : opened;
  const [open, setOpen] = useState<Sale | null>(null);
  const client = useApolloClient();
  const t = useT();
  return (
    <>
      <ViewDialog
        title={t('staff.salesBy', { name: member.name })}
        description={member.salesThisMonth ? monthSalesLabel(t, member.salesThisMonth) : undefined}
        onClose={onClose}
        footer={<Button onClick={onClose}>{t('common.done')}</Button>}
      >
        <Card.Root borderRadius="xl" borderWidth="1px" borderColor="border.muted" overflow="hidden">
          <TableView columns={saleColumns(t)}>
            <CursorPages
              renderPage={(slot) => <SalesChunk filter={{ cashierId: member.id }} slot={slot} onOpen={setOpen} />}
            />
          </TableView>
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
