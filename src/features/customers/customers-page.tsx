'use client';

import { useQuery } from '@apollo/client/react';
import { Avatar, Button, HStack, Link, Table, Text } from '@chakra-ui/react';
import { Contact, Pencil, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { DataTable, NoWrapCell } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { PageRows, PagingBar, usePaging } from '@/components/paging';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import { useT } from '@/lib/i18n/i18n';
import { formatPhone } from '@/lib/phone';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { CustomerDialog, type Customer } from './customer-dialogs';
import { CustomersDocument } from './documents';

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

      <DataTable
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
        <Button size="xs" variant="ghost" onClick={onEdit} aria-label={t('common.editName', { name: customer.name })}>
          <Pencil />
          {t('common.edit')}
        </Button>
      </Table.Cell>
    </Table.Row>
  );
}
