'use client';

import { Box, Card, chakra, Skeleton, Table, type TableCellProps, type TableRowProps } from '@chakra-ui/react';
import { createContext, useContext, type ReactNode } from 'react';

export interface Column {
  /** The heading; empty for a column of buttons. */
  label: string;
  /** Numbers and money line up on the right. */
  numeric?: boolean;
}

/** How many columns the table around has, so a full-width row can span them; null outside a table. */
const ColumnCount = createContext<number | null>(null);

/** The column headings and rows of a table, scrolling sideways when the screen is too narrow for it. */
export function TableView({ columns, children, testId }: { columns: readonly Column[]; children: ReactNode; testId?: string }) {
  return (
    <Table.ScrollArea>
      <Table.Root size="sm" data-testid={testId}>
        <Table.Header>
          <Table.Row background="bg.subtle">
            {columns.map((column, index) => (
              <Table.ColumnHeader
                key={`${column.label}-${index}`}
                textAlign={column.numeric ? 'end' : 'start'}
                whiteSpace="nowrap"
                color="fg.muted"
                fontWeight="semibold"
              >
                {column.label}
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <ColumnCount.Provider value={columns.length}>{children}</ColumnCount.Provider>
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

/**
 * A page's main table, on a card of its own, with `footer` (the page buttons) under it. `outlined` draws its edge,
 * for a table on a white dialog.
 */
export function DataTable({
  columns,
  footer,
  outlined = false,
  children,
}: {
  columns: readonly Column[];
  footer?: ReactNode;
  outlined?: boolean;
  children: ReactNode;
}) {
  return (
    <Card.Root borderRadius="2xl" borderWidth={outlined ? '1px' : '0'} borderColor="border.muted" overflow="hidden">
      <TableView columns={columns}>{children}</TableView>
      {footer}
    </Card.Root>
  );
}

/** Something across the whole table (an empty notice, Load more, a placeholder); outside a table, shown as it is. */
export function FullWidthRow({ children }: { children: ReactNode }) {
  const span = useContext(ColumnCount);
  if (span === null) return <>{children}</>;
  return (
    <Table.Row>
      <Table.Cell colSpan={span} padding="0">
        {children}
      </Table.Cell>
    </Table.Row>
  );
}

/** A row that opens its item on a click anywhere in it. Put an OpenButton in the first cell for the keyboard. */
export function ClickableRow({ onOpen, ...props }: TableRowProps & { onOpen: () => void }) {
  return <Table.Row cursor="pointer" _hover={{ background: 'bg.muted' }} onClick={onOpen} {...props} />;
}

/**
 * The item's number as a button: reached with Tab and pressed with Enter, its click reaches the ClickableRow around
 * it, which opens the item.
 */
export function OpenButton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <chakra.button
      type="button"
      aria-label={label}
      fontWeight="semibold"
      cursor="pointer"
      whiteSpace="nowrap"
      _focusVisible={{ outline: '2px solid', outlineColor: 'brand.solid', borderRadius: 'sm' }}
    >
      {children}
    </chakra.button>
  );
}

/** A cell that keeps its text on one line: times, numbers, money. */
export function NoWrapCell(props: TableCellProps) {
  return <Table.Cell whiteSpace="nowrap" {...props} />;
}

/** Placeholder rows while a table that loads all at once is on its way. */
export function LoadingRows({ count = 3 }: { count?: number }) {
  return Array.from({ length: count }, (_, index) => (
    <FullWidthRow key={index}>
      <Box padding="4">
        <Skeleton height="6" />
      </Box>
    </FullWidthRow>
  ));
}
