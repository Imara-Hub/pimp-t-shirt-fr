'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Card, EmptyState, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { ArrowRight, History } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, LoadMore, PagePending, type PageSlot } from '@/components/cursor-pages';
import { FilterSelect } from '@/components/filter-select';
import { productLabel } from '@/lib/validation/catalogue';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import type { AuditEntityType, AuditLogQuery } from '@/gql/graphql';
import { AuditLogDocument, AuditNamesDocument } from './documents';
import { ACTION_LABELS, actorLabel, displayValue, ENTITY_LABELS, fieldLabel, formatTime } from './labels';

const PAGE_SIZE = 50;
const ENTITY_OPTIONS = (Object.keys(ENTITY_LABELS) as AuditEntityType[]).map((type) => ({
  value: type,
  label: ENTITY_LABELS[type],
}));

type Entry = AuditLogQuery['auditLog']['items'][number];

export function AuditPage() {
  const [entityType, setEntityType] = useState<AuditEntityType | ''>('');
  const { data: names } = useQuery(AuditNamesDocument);

  const nameOf = (entry: Entry): string | null => {
    if (entry.entityType === 'USER') return names?.users.find((user) => user.id === entry.entityId)?.name ?? null;
    if (entry.entityType === 'PRODUCT') {
      const product = names?.products.find((p) => p.id === entry.entityId);
      return product ? productLabel(product) : null;
    }
    // A print price entry names its size and sides in the reason.
    return entry.entityType === 'PRINT_PRICE' ? entry.reason : null;
  };

  return (
    <>
      <PageHeader title="Audit log" description="Every change to staff, prices and fees: who made it, and when." />

      <Box marginBottom="4">
        <FilterSelect
          label="Show changes to"
          allLabel="All changes"
          value={entityType}
          options={ENTITY_OPTIONS}
          onChange={setEntityType}
        />
      </Box>

      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0">
          <CursorPages
            key={entityType}
            renderPage={(slot) => <AuditChunk entityType={entityType} slot={slot} nameOf={nameOf} />}
          />
        </Stack>
      </Card.Root>
    </>
  );
}

interface AuditChunkProps {
  entityType: AuditEntityType | '';
  slot: PageSlot;
  nameOf: (entry: Entry) => string | null;
}

function AuditChunk({ entityType, slot, nameOf }: AuditChunkProps) {
  const { after } = slot;
  const { data, error } = useQuery(AuditLogDocument, {
    variables: { filter: entityType ? { entityType } : null, first: PAGE_SIZE, after },
    fetchPolicy: 'network-only',
  });

  if (!data) return <PagePending error={error} />;
  const { items, nextCursor } = data.auditLog;
  if (items.length === 0 && after === null) {
    return (
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator>
            <History />
          </EmptyState.Indicator>
          <EmptyState.Title>No changes recorded yet</EmptyState.Title>
        </EmptyState.Content>
      </EmptyState.Root>
    );
  }

  return (
    <>
      {items.map((entry) => (
        <AuditRow key={entry.id} entry={entry} subject={nameOf(entry)} />
      ))}
      <LoadMore slot={slot} nextCursor={nextCursor} />
    </>
  );
}

function AuditRow({ entry, subject }: { entry: Entry; subject: string | null }) {
  return (
    <ListRow data-testid="audit-row">
      <Flex justifyContent="space-between" gap="3" flexWrap="wrap" alignItems="baseline">
        <HStack gap="2" flexWrap="wrap">
          <Badge variant="subtle" colorPalette={entry.action === 'USER_LOCKED' ? 'red' : 'brand'}>
            {ACTION_LABELS[entry.action]}
          </Badge>
          {subject && <Text fontWeight="semibold">{subject}</Text>}
        </HStack>
        <Text fontSize="sm" color="fg.muted">
          {actorLabel(entry.actorName)} · {formatTime(entry.createdAt)}
        </Text>
      </Flex>
      {entry.changes.length > 0 && (
        <Stack gap="1" marginTop="2">
          {entry.changes.map((change) => (
            <HStack key={change.field} gap="2" fontSize="sm" flexWrap="wrap">
              <Text color="fg.muted" minWidth="28">
                {fieldLabel(change.field)}
              </Text>
              {change.from !== null && (
                <>
                  <Text textDecoration="line-through" color="fg.subtle">
                    {displayValue(change.field, change.from)}
                  </Text>
                  <ArrowRight size={14} />
                </>
              )}
              <Text fontWeight="medium">{displayValue(change.field, change.to)}</Text>
            </HStack>
          ))}
        </Stack>
      )}
      {entry.reason && entry.entityType !== 'PRINT_PRICE' && (
        <Text fontSize="sm" color="fg.muted" marginTop="1">
          {entry.reason}
        </Text>
      )}
    </ListRow>
  );
}
