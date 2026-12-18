'use client';

import { Box, Button, Flex, Skeleton } from '@chakra-ui/react';
import { Fragment, useState, type ReactNode } from 'react';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';
import { FullWidthRow } from './data-table';
import { ErrorAlert } from './error-alert';

export interface PageSlot {
  /** Cursor this page starts after; null for the first page. */
  after: string | null;
  /** Only the last loaded page shows "Load more". */
  isLast: boolean;
  /** Adds the page after `cursor` below. */
  loadMore: (cursor: string) => void;
}

/**
 * A newest-first list loaded a page at a time: renders one page per cursor, each with its own query.
 * Give it a `key` that changes with the filters, so a new filter starts again from the first page.
 */
export function CursorPages({ renderPage }: { renderPage: (slot: PageSlot) => ReactNode }) {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  return cursors.map((after, index) => (
    <Fragment key={after ?? 'first'}>
      {renderPage({
        after,
        isLast: index === cursors.length - 1,
        loadMore: (cursor) => setCursors((current) => [...current, cursor]),
      })}
    </Fragment>
  ));
}

/** The "Load more" button under the last page, when there is a next page. */
export function LoadMore({ slot, nextCursor }: { slot: PageSlot; nextCursor: string | null | undefined }) {
  const t = useT();
  if (!slot.isLast || !nextCursor) return null;
  return (
    <FullWidthRow>
      <Flex justifyContent="center" padding="4">
        <Button variant="outline" size="sm" onClick={() => slot.loadMore(nextCursor)}>
          {t('common.loadMore')}
        </Button>
      </Flex>
    </FullWidthRow>
  );
}

/** What a page shows until its rows arrive: the error, or a placeholder. In a table, across the whole of it. */
export function PagePending({ error }: { error: unknown }) {
  return (
    <FullWidthRow>
      {error ? (
        <ErrorAlert message={readGraphQLError(error).message} borderRadius="0" />
      ) : (
        <Box padding="5">
          <Skeleton height="12" />
        </Box>
      )}
    </FullWidthRow>
  );
}

/**
 * One page of a list: the placeholder until it arrives, `empty` when the very first page has nothing, otherwise
 * its rows and, under the last page, Load more.
 */
export function PageItems<T extends { id: string }>({
  page,
  error,
  slot,
  empty,
  renderItem,
}: {
  page: { items: readonly T[]; nextCursor?: string | null } | undefined;
  error: unknown;
  slot: PageSlot;
  empty: ReactNode;
  renderItem: (item: T) => ReactNode;
}) {
  if (!page) return <PagePending error={error} />;
  if (page.items.length === 0 && slot.after === null) return <FullWidthRow>{empty}</FullWidthRow>;
  return (
    <>
      {page.items.map((item) => (
        <Fragment key={item.id}>{renderItem(item)}</Fragment>
      ))}
      <LoadMore slot={slot} nextCursor={page.nextCursor} />
    </>
  );
}
