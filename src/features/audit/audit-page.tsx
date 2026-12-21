'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, HStack, Stack, Table, Text } from '@chakra-ui/react';
import { ArrowRight, History } from 'lucide-react';
import { useState } from 'react';
import { DataTable, NoWrapCell } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { PageRows, PagingBar, usePaging } from '@/components/paging';
import { FilterSelect } from '@/components/filter-select';
import { productLabel } from '@/lib/validation/catalogue';
import { PageHeader } from '@/components/page-header';
import type { AuditEntityType, AuditLogQuery } from '@/gql/graphql';
import { AuditLogDocument, AuditNamesDocument } from './documents';
import { useDates, useT } from '@/lib/i18n/i18n';
import { actorLabel, displayValue, fieldLabel } from './labels';

const ENTITY_TYPES = [
  'USER',
  'INVITE',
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
  const paging = usePaging(entityType);
  const { data, previousData, error } = useQuery(AuditLogDocument, {
    variables: { filter: entityType ? { entityType } : null, first: paging.size, offset: paging.offset },
    fetchPolicy: 'network-only',
  });
  const page = (data ?? previousData)?.auditLog;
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

      <DataTable
        title={t('table.audit')}
        description={t('table.auditNote')}
        toolbar={
          <>
            <FilterSelect
              label={t('activity.showChangesTo')}
              allLabel={t('activity.allChanges')}
              value={entityType}
              options={ENTITY_TYPES.map((type) => ({ value: type, label: t(`audit.entity.${type}`) }))}
              onChange={setEntityType}
            />
          </>
        }
        columns={[
          { label: t('col.time') },
          { label: t('col.by') },
          { label: t('col.what') },
          { label: t('col.item') },
          { label: t('col.changes') },
          { label: t('common.why') },
        ]}
        footer={<PagingBar paging={paging} total={page?.total} />}
      >
        <PageRows
          page={page}
          error={error}
          empty={<EmptyNotice icon={History} title={t('activity.empty')} />}
          renderItem={(entry) => <AuditRow entry={entry} subject={nameOf(entry)} />}
        />
      </DataTable>
    </>
  );
}

function AuditRow({ entry, subject }: { entry: Entry; subject: string | null }) {
  const t = useT();
  const dates = useDates();
  return (
    <Table.Row data-testid="audit-row" verticalAlign="top">
      <NoWrapCell>{dates.time(entry.createdAt)}</NoWrapCell>
      <Table.Cell>{actorLabel(t, entry.actorName)}</Table.Cell>
      <Table.Cell>
        <Badge variant="subtle" colorPalette={entry.action === 'USER_LOCKED' ? 'red' : 'brand'}>
          {t(`audit.action.${entry.action}`)}
        </Badge>
      </Table.Cell>
      <Table.Cell fontWeight="semibold">{subject}</Table.Cell>
      <Table.Cell>
        <Stack gap="1">
          {entry.changes.map((change) => (
            <HStack key={change.field} gap="2" flexWrap="wrap">
              <Text color="fg.muted">{fieldLabel(t, change.field)}</Text>
              {change.from !== null && (
                <>
                  <Text textDecoration="line-through" color="fg.subtle">
                    {displayValue(t, change.field, change.from)}
                  </Text>
                  <Box as="span" color="fg.muted">
                    <ArrowRight size={14} />
                  </Box>
                </>
              )}
              <Text fontWeight="medium">{displayValue(t, change.field, change.to)}</Text>
            </HStack>
          ))}
        </Stack>
      </Table.Cell>
      <Table.Cell color="fg.muted" minWidth="40">
        {entry.entityType !== 'PRINT_PRICE' && entry.reason}
      </Table.Cell>
    </Table.Row>
  );
}
