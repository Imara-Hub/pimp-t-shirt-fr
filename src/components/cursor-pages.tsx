'use client';

import { Box, Button, Flex, Skeleton } from '@chakra-ui/react';
import { Fragment, useState, type ReactNode } from 'react';
import { readGraphQLError } from '@/lib/graphql/errors';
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
  if (!slot.isLast || !nextCursor) return null;
  return (
    <Flex justifyContent="center" padding="4">
      <Button variant="outline" size="sm" onClick={() => slot.loadMore(nextCursor)}>
        Load more
      </Button>
    </Flex>
  );
}

/** What a page shows until its rows arrive: the error, or a placeholder. */
export function PagePending({ error }: { error: unknown }) {
  return error ? (
    <ErrorAlert message={readGraphQLError(error).message} borderRadius="0" />
  ) : (
    <Box padding="5">
      <Skeleton height="12" />
    </Box>
  );
}
