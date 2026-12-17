'use client';

import { useQuery } from '@apollo/client/react';
import { Avatar, Box, Button, Card, EmptyState, Flex, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { Contact, Pencil, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, LoadMore, PagePending, type PageSlot } from '@/components/cursor-pages';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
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

  return (
    <>
      <PageHeader
        title="Customers"
        description="People who buy or order prints, and how to reach them."
        action={
          <Button onClick={() => setDialog({ kind: 'add' })} fontWeight="bold">
            <UserPlus />
            Add customer
          </Button>
        }
      />

      <SearchBox label="Search customers" placeholder="Search by name or phone" value={search} onChange={setSearch} marginBottom="4" />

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

  if (!data) return <PagePending error={error} />;
  const { items, nextCursor } = data.customers;
  if (items.length === 0 && slot.after === null) {
    return (
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator>
            <Contact />
          </EmptyState.Indicator>
          <EmptyState.Title>{search ? 'Nobody matches' : 'No customers yet'}</EmptyState.Title>
          <EmptyState.Description>
            {search ? 'Try part of the name, or the phone number.' : 'Add a customer to keep their number for later orders.'}
          </EmptyState.Description>
        </EmptyState.Content>
      </EmptyState.Root>
    );
  }

  return (
    <>
      {items.map((customer) => (
        <CustomerRow key={customer.id} customer={customer} onEdit={() => onEdit(customer)} />
      ))}
      <LoadMore slot={slot} nextCursor={nextCursor} />
    </>
  );
}

function CustomerRow({ customer, onEdit }: { customer: Customer; onEdit: () => void }) {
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
        <Button size="xs" variant="ghost" onClick={onEdit} aria-label={`Edit ${customer.name}`} flexShrink={0}>
          <Pencil />
          Edit
        </Button>
      </Flex>
    </ListRow>
  );
}
