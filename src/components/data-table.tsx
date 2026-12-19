'use client';

import { Box, Button, Card, chakra, Flex, Heading, Skeleton, Stack, Table, Text, type ButtonProps, type TableCellProps, type TableRowProps } from '@chakra-ui/react';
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
      <Table.Root size="md" data-testid={testId}>
        <Table.Header>
          <Table.Row background="transparent">
            {columns.map((column, index) => (
              <Table.ColumnHeader
                key={`${column.label}-${index}`}
                textAlign={column.numeric ? 'end' : 'start'}
                whiteSpace="nowrap"
                color="fg"
                fontWeight="semibold"
                borderColor="border"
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
 * A page's main table on a card of its own: an optional `title` and line under it, the list's search and filters
 * (`toolbar`) in a bar above the rows, and `footer` (the page buttons) under them.
 */
export function DataTable({
  columns,
  title,
  description,
  toolbar,
  footer,
  children,
}: {
  columns: readonly Column[];
  title?: string;
  description?: string;
  toolbar?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card.Root borderRadius="xl" borderWidth="1px" borderColor="border.muted" boxShadow="xs" overflow="hidden">
      {(title || toolbar) && (
        <Stack gap="4" paddingX={{ base: '4', md: '5' }} paddingTop="5" paddingBottom="2">
          {title && (
            <Stack gap="1">
              <Heading size="md" fontWeight="semibold">
                {title}
              </Heading>
              {description && (
                <Text fontSize="sm" color="fg.muted">
                  {description}
                </Text>
              )}
            </Stack>
          )}
          {toolbar && (
            <Flex direction={{ base: 'column', md: 'row' }} gap="3" alignItems={{ base: 'stretch', md: 'center' }}>
              {toolbar}
            </Flex>
          )}
        </Stack>
      )}
      <TableView columns={columns}>{children}</TableView>
      {footer}
    </Card.Root>
  );
}

/** Something across the whole table (an empty notice, a placeholder); outside a table, shown as it is. */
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

/** A small framed button with an icon for a row's actions (Edit, New PIN…); `danger` ones are red. */
export function RowButton({ danger = false, ...props }: ButtonProps & { danger?: boolean }) {
  return (
    <Button
      size="xs"
      variant="outline"
      borderRadius="md"
      background="bg"
      color={danger ? 'fg.error' : 'fg'}
      borderColor={danger ? 'red.muted' : 'border'}
      _hover={{ background: danger ? 'red.subtle' : 'bg.muted' }}
      {...props}
    />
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

/** Label-and-figure rows for a two-column TableView, e.g. "Sold · TZS 74,000"; `strong` rows are bold (a total). */
export function FigureRows({ rows }: { rows: readonly { label: string; value: string; strong?: boolean }[] }) {
  return rows.map((row) => (
    <Table.Row key={row.label} fontWeight={row.strong ? 'bold' : undefined}>
      <Table.Cell>{row.label}</Table.Cell>
      <NoWrapCell textAlign="end">{row.value}</NoWrapCell>
    </Table.Row>
  ));
}
