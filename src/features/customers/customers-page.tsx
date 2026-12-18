'use client';

import { useQuery } from '@apollo/client/react';
import { Avatar, Box, Button, Card, Flex, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { Contact, Pencil, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { ListRow } from '@/components/list-row';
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

      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0">
          <CursorPages
            key={`${settledSearch}-${listVersion}`}
            renderPage={(slot) => (
              <CustomersChunk
                search={settledSearch}
                slot={slot}
                onEdit={(customer) => setDialog({ kind: 'edit', customer })}
              />
            )}
          />
        </Stack>
      </Card.Root>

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
    <ListRow data-testid="customer-row">
      <Flex justifyContent="space-between" alignItems="center" gap="3">
        <HStack gap="3" minWidth="0">
          <Avatar.Root size="md">
            <Avatar.Fallback name={customer.name} />
          </Avatar.Root>
          <Box minWidth="0">
            <Text fontWeight="semibold" truncate>
              {customer.name}
            </Text>
            <Link href={`tel:${customer.phone}`} fontSize="sm" color="fg.muted">
              {formatPhone(customer.phone)}
            </Link>
            {customer.note && (
              <Text fontSize="sm" color="fg.muted" truncate>
                {customer.note}
              </Text>
            )}
          </Box>
        </HStack>
        <Button size="xs" variant="ghost" onClick={onEdit} aria-label={t('common.editName', { name: customer.name })} flexShrink={0}>
          <Pencil />
          {t('common.edit')}
        </Button>
      </Flex>
    </ListRow>
  );
}
