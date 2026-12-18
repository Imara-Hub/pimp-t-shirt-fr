'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { ArrowRight, History } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { productLabel } from '@/lib/validation/catalogue';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import type { AuditEntityType, AuditLogQuery } from '@/gql/graphql';
import { AuditLogDocument, AuditNamesDocument } from './documents';
import { useDates, useT } from '@/lib/i18n/i18n';
import { actorLabel, displayValue, fieldLabel } from './labels';

const PAGE_SIZE = 50;
const ENTITY_TYPES = [
  'USER',
  'PRODUCT',
  'PRINT_PRICE',
  'PRICING',
  'VARIANT',
  'SALE',
  'PRINT_ORDER',
] as const satisfies readonly AuditEntityType[];

type Entry = AuditLogQuery['auditLog']['items'][number];

export function AuditPage() {
  const [entityType, setEntityType] = useState<AuditEntityType | ''>('');
  const { data: names } = useQuery(AuditNamesDocument);
  const t = useT();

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
      <PageHeader title={t('nav.activity')} description={t('activity.description')} />

      <Box marginBottom="4">
        <FilterSelect
          label={t('activity.showChangesTo')}
          allLabel={t('activity.allChanges')}
          value={entityType}
          options={ENTITY_TYPES.map((type) => ({ value: type, label: t(`audit.entity.${type}`) }))}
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
  const t = useT();
  const { data, error } = useQuery(AuditLogDocument, {
    variables: { filter: entityType ? { entityType } : null, first: PAGE_SIZE, after },
    fetchPolicy: 'network-only',
  });

  return (
    <PageItems
      page={data?.auditLog}
      error={error}
      slot={slot}
      empty={<EmptyNotice icon={History} title={t('activity.empty')} />}
      renderItem={(entry) => <AuditRow entry={entry} subject={nameOf(entry)} />}
    />
  );
}

function AuditRow({ entry, subject }: { entry: Entry; subject: string | null }) {
  const t = useT();
  const dates = useDates();
  return (
    <ListRow data-testid="audit-row">
      <Flex justifyContent="space-between" gap="3" flexWrap="wrap" alignItems="baseline">
        <HStack gap="2" flexWrap="wrap">
          <Badge variant="subtle" colorPalette={entry.action === 'USER_LOCKED' ? 'red' : 'brand'}>
            {t(`audit.action.${entry.action}`)}
          </Badge>
          {subject && <Text fontWeight="semibold">{subject}</Text>}
        </HStack>
        <Text fontSize="sm" color="fg.muted">
          {actorLabel(t, entry.actorName)} · {dates.time(entry.createdAt)}
        </Text>
      </Flex>
      {entry.changes.length > 0 && (
        <Stack gap="1" marginTop="2">
          {entry.changes.map((change) => (
            <HStack key={change.field} gap="2" fontSize="sm" flexWrap="wrap">
              <Text color="fg.muted" minWidth="28">
                {fieldLabel(t, change.field)}
              </Text>
              {change.from !== null && (
                <>
                  <Text textDecoration="line-through" color="fg.subtle">
                    {displayValue(t, change.field, change.from)}
                  </Text>
                  <ArrowRight size={14} />
                </>
              )}
              <Text fontWeight="medium">{displayValue(t, change.field, change.to)}</Text>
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
