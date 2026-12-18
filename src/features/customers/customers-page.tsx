'use client';

import { useQuery } from '@apollo/client/react';
import { Avatar, Button, HStack, Link, Table, Text } from '@chakra-ui/react';
import { Contact, Pencil, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { DataTable, NoWrapCell } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import { useT } from '@/lib/i18n/i18n';
import { formatPhone } from '@/lib/phone';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { CustomerDialog, type Customer } from './customer-dialogs';
import { CustomersDocument } from './documents';

const PAGE_SIZE = 50;

type OpenDialog = { kind: 'add' } | { kind: 'edit'; customer: Customer } | null;

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const settledSearch = useDebouncedValue(search.trim());
  const [dialog, setDialog] = useState<OpenDialog>(null);
  // Bumped after adding someone: the list starts again from the top, where they now are.
  const [listVersion, setListVersion] = useState(0);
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

      <SearchBox label={t('customers.search')} placeholder={t('customers.searchPlaceholder')} value={search} onChange={setSearch} marginBottom="4" />

      <DataTable columns={[{ label: t('common.name') }, { label: t('col.phone') }, { label: t('common.note') }, { label: '' }]}>
        <CursorPages
          key={`${settledSearch}-${listVersion}`}
          renderPage={(slot) => (
            <CustomersChunk search={settledSearch} slot={slot} onEdit={(customer) => setDialog({ kind: 'edit', customer })} />
          )}
        />
      </DataTable>

      {dialog && (
        <CustomerDialog
          {...(dialog.kind === 'edit' ? { customer: dialog.customer } : {})}
          onAdded={() => setListVersion((version) => version + 1)}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

function CustomersChunk({ search, slot, onEdit }: { search: string; slot: PageSlot; onEdit: (customer: Customer) => void }) {
  const { data, error } = useQuery(CustomersDocument, {
    variables: { search: search || null, first: PAGE_SIZE, after: slot.after },
    fetchPolicy: 'network-only',
  });
  const t = useT();

  return (
    <PageItems
      page={data?.customers}
      error={error}
      slot={slot}
      empty={
        <EmptyNotice
          icon={Contact}
          title={search ? t('customers.noMatch') : t('customers.empty')}
          description={search ? t('customers.tryAnother') : t('customers.addHint')}
        />
      }
      renderItem={(customer) => <CustomerRow customer={customer} onEdit={() => onEdit(customer)} />}
    />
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
