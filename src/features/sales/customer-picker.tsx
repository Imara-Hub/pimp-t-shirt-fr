'use client';

import { useQuery } from '@apollo/client/react';
import { Button, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { SearchBox } from '@/components/search-box';
import { CustomerDialog, type Customer } from '@/features/customers/customer-dialogs';
import { CustomersDocument } from '@/features/customers/documents';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/lib/i18n/i18n';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { Tip } from '@/components/tip';

const SUGGESTIONS = 5;

/** Picks the (optional) customer for a sale: search by name or phone, or add someone new. */
export function CustomerPicker({ value, onChange }: { value: Customer | null; onChange: (customer: Customer | null) => void }) {
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const t = useT();
  const settled = useDebouncedValue(search.trim());
  const { data } = useQuery(CustomersDocument, {
    variables: { search: settled, first: SUGGESTIONS, offset: 0 },
    skip: settled === '' || value !== null,
  });

  if (value) {
    return (
      <Flex justifyContent="space-between" alignItems="center" gap="2" data-testid="picked-customer">
        <Stack gap="0">
          <Text fontWeight="semibold">{value.name}</Text>
          <Text fontSize="sm" color="fg.muted">
            {formatPhone(value.phone)}
          </Text>
        </Stack>
        <Tip label={t('customer.remove')}>
          <Button size="xs" variant="ghost" onClick={() => onChange(null)} aria-label={t('customer.remove')}>
            <X />
          </Button>
        </Tip>
      </Flex>
    );
  }

  const matches = settled === '' ? [] : (data?.customers.items ?? []);
  return (
    <Stack gap="2">
      <HStack gap="2">
        <SearchBox label={t('customer.find')} placeholder={t('customer.placeholder')} value={search} onChange={setSearch} flex="1" />
        <Tip label={t('customer.addNew')}>
          <Button variant="outline" onClick={() => setAdding(true)} aria-label={t('customer.addNew')}>
            <UserPlus />
          </Button>
        </Tip>
      </HStack>
      {matches.map((customer) => (
        <Button
          key={customer.id}
          variant="ghost"
          justifyContent="space-between"
          onClick={() => {
            onChange(customer);
            setSearch('');
          }}
        >
          <Text>{customer.name}</Text>
          <Text color="fg.muted" fontWeight="normal">
            {formatPhone(customer.phone)}
          </Text>
        </Button>
      ))}
      {adding && <CustomerDialog onAdded={onChange} onClose={() => setAdding(false)} />}
    </Stack>
  );
}
