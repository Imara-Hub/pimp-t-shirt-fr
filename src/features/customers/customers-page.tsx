'use client';

import { useQuery } from '@apollo/client/react';
import { Avatar, Button, HStack, Link, Table, Text } from '@chakra-ui/react';
import { Contact, Pencil, ReceiptText, UserPlus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { DataTable, NoWrapCell, RowButton } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { PageRows, PagingBar, usePaging } from '@/components/paging';
import { StatRow } from '@/components/stat-row';
import { StatTile } from '@/components/stat-tile';
import type { CustomerSummaryQuery } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import { useT } from '@/lib/i18n/i18n';
import { formatPhone } from '@/lib/phone';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { CustomerDialog, type Customer } from './customer-dialogs';
import { CustomerSummaryDocument, CustomersDocument } from './documents';

type OpenDialog = { kind: 'add' } | { kind: 'edit'; customer: Customer } | null;

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const settledSearch = useDebouncedValue(search.trim());
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const paging = usePaging(settledSearch);
  const { data, previousData, error, refetch } = useQuery(CustomersDocument, {
    variables: { search: settledSearch || null, first: paging.size, offset: paging.offset },
    fetchPolicy: 'network-only',
  });
  const page = (data ?? previousData)?.customers;
  const summary = useQuery(CustomerSummaryDocument, { fetchPolicy: 'cache-and-network' });
  const t = useT();

  return (
    <>
      <PageHeader
        title={t('nav.customers')}
        description={t('customers.description')}
        action={
          <Button onClick={() => setDialog({ kind: 'add' })} fontWeight="bold">
            <UserPlus />
            {t('customers.add')}
          </Button>
        }
      />

      <CustomerFigures summary={summary.data?.customerSummary} />

      <DataTable
        title={t('table.customers')}
        description={t('table.customersNote')}
        toolbar={<SearchBox label={t('customers.search')} placeholder={t('customers.searchPlaceholder')} value={search} onChange={setSearch} flex="1" />}
        columns={[{ label: t('common.name') }, { label: t('col.phone') }, { label: t('common.note') }, { label: '' }]}
        footer={<PagingBar paging={paging} total={page?.total} />}
      >
        <PageRows
          page={page}
          error={error}
          empty={
            <EmptyNotice
              icon={Contact}
              title={settledSearch ? t('customers.noMatch') : t('customers.empty')}
              description={settledSearch ? t('customers.tryAnother') : t('customers.addHint')}
            />
          }
          renderItem={(customer) => <CustomerRow customer={customer} onEdit={() => setDialog({ kind: 'edit', customer })} />}
        />
      </DataTable>

      {dialog && (
        <CustomerDialog
          {...(dialog.kind === 'edit' ? { customer: dialog.customer } : {})}
          // Newest first: back to the first page, where they now are.
          onAdded={() => {
            paging.setPage(1);
            void refetch({ offset: 0 });
            void summary.refetch();
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

function CustomerRow({ customer, onEdit }: { customer: Customer; onEdit: () => void }) {
  const t = useT();
  return (
    <Table.Row data-testid="customer-row">
      <Table.Cell>
        <HStack gap="3">
          <Avatar.Root size="sm">
            <Avatar.Fallback name={customer.name} />
          </Avatar.Root>
          <Text fontWeight="semibold">{customer.name}</Text>
        </HStack>
      </Table.Cell>
      <NoWrapCell>
        <Link href={`tel:${customer.phone}`} color="fg.muted">
          {formatPhone(customer.phone)}
        </Link>
      </NoWrapCell>
      <Table.Cell color="fg.muted" minWidth="40">
        {customer.note}
      </Table.Cell>
      <Table.Cell textAlign="end">
        <RowButton onClick={onEdit} aria-label={t('common.editName', { name: customer.name })}>
          <Pencil />
          {t('common.edit')}
        </RowButton>
      </Table.Cell>
    </Table.Row>
  );
}

function CustomerFigures({ summary }: { summary: CustomerSummaryQuery['customerSummary'] | undefined }) {
  const t = useT();
  return (
    <StatRow>
      <StatTile icon={Contact} label={t('customerTiles.total')} value={summary && String(summary.total)} hint={t('customerTiles.totalHint')} />
      <StatTile accent="green" icon={UserPlus} label={t('customerTiles.new')} value={summary && String(summary.newThisMonth)} hint={t('customerTiles.newHint')} />
      <StatTile accent="orange" icon={ReceiptText} label={t('customerTiles.owing')} value={summary && String(summary.owingCount)} hint={t('customerTiles.owingHint')} />
      <StatTile accent="red" icon={Wallet} label={t('customerTiles.owed')} value={summary && formatMoney(summary.owingTotal)} hint={t('customerTiles.owedHint')} />
    </StatRow>
  );
}
