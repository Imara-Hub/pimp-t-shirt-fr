'use client';

import { Box, ButtonGroup, Flex, HStack, IconButton, Pagination, Skeleton, Text } from '@chakra-ui/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';
import { FullWidthRow } from './data-table';
import { ErrorAlert } from './error-alert';
import { AppSelect } from './select';
import { Tip } from './tip';

const PAGE_SIZES = ['25', '50', '100'] as const;

export interface Paging {
  /** From 1. */
  page: number;
  size: number;
  /** Rows before this page: what the server skips. */
  offset: number;
  setPage: (page: number) => void;
  setSize: (size: number) => void;
}

/**
 * Which page of a list is shown and how many rows a page holds. A new `resetKey` (the filters changed) starts again
 * from the first page.
 */
export function usePaging(resetKey: string): Paging {
  const [size, setSize] = useState(25);
  const [at, setAt] = useState({ key: resetKey, page: 1 });
  const page = at.key === resetKey ? at.page : 1;
  return {
    page,
    size,
    offset: (page - 1) * size,
    setPage: (next) => setAt({ key: resetKey, page: next }),
    setSize: (next) => {
      setSize(next);
      setAt({ key: resetKey, page: 1 });
    },
  };
}

/**
 * The rows of one page in a table: the error or a placeholder until they arrive, `empty` when nothing matches,
 * otherwise each item.
 */
export function PageRows<T extends { id: string }>({
  page,
  error,
  empty,
  renderItem,
}: {
  page: { items: readonly T[] } | undefined;
  error: unknown;
  empty: ReactNode;
  renderItem: (item: T) => ReactNode;
}) {
  if (error || !page) {
    return (
      <FullWidthRow>
        <PagePending error={error} />
      </FullWidthRow>
    );
  }
  if (page.items.length === 0) return <FullWidthRow>{empty}</FullWidthRow>;
  return page.items.map((item) => <Fragment key={item.id}>{renderItem(item)}</Fragment>);
}

/** What a list shows until it arrives: the error, or a placeholder. */
export function PagePending({ error }: { error: unknown }) {
  return error ? (
    <ErrorAlert message={readGraphQLError(error).message} borderRadius="0" />
  ) : (
    <Box padding="5">
      <Skeleton height="12" />
    </Box>
  );
}

/** Under a table: which rows are shown out of how many, how many a page holds, and the page buttons. */
export function PagingBar({ paging, total }: { paging: Paging; total: number | undefined }) {
  const t = useT();
  if (!total) return null;
  const from = paging.offset + 1;
  const to = Math.min(paging.offset + paging.size, total);
  return (
    <Flex
      data-testid="paging"
      justifyContent="space-between"
      alignItems="center"
      gap="3"
      flexWrap="wrap"
      paddingX="4"
      paddingY="3"
      borderTopWidth="1px"
      borderColor="border.muted"
    >
      <HStack gap="3">
        <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap">
          {t('paging.showing', { from, to, total })}
        </Text>
        <AppSelect
          label={t('paging.perPage')}
          hideLabel
          size="sm"
          width="20"
          value={String(paging.size)}
          options={PAGE_SIZES.map((size) => ({ value: size, label: size }))}
          onChange={(size) => paging.setSize(Number(size))}
        />
      </HStack>
      {total > paging.size && (
        <Pagination.Root
          count={total}
          pageSize={paging.size}
          page={paging.page}
          siblingCount={1}
          onPageChange={(details) => paging.setPage(details.page)}
          translations={{
            prevTriggerLabel: t('paging.previous'),
            nextTriggerLabel: t('paging.next'),
            itemLabel: ({ page }) => t('paging.page', { page }),
          }}
        >
          <ButtonGroup variant="ghost" size="sm" gap="1">
            <Tip label={t('paging.previous')}>
              <Pagination.PrevTrigger asChild>
                <IconButton borderRadius="lg">
                  <ChevronLeft />
                </IconButton>
              </Pagination.PrevTrigger>
            </Tip>
            <Pagination.Items
              ellipsis={
                <Text as="span" paddingX="1" color="fg.muted">
                  …
                </Text>
              }
              render={(item) => (
                <IconButton borderRadius="lg" variant={{ base: 'ghost', _selected: 'solid' }}>
                  {item.value}
                </IconButton>
              )}
            />
            <Tip label={t('paging.next')}>
              <Pagination.NextTrigger asChild>
                <IconButton borderRadius="lg">
                  <ChevronRight />
                </IconButton>
              </Pagination.NextTrigger>
            </Tip>
          </ButtonGroup>
        </Pagination.Root>
      )}
    </Flex>
  );
}
