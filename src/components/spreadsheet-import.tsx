'use client';

import { Box, Button, HStack, Stack, Table, Text } from '@chakra-ui/react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { useT } from '@/lib/i18n/i18n';
import { readSpreadsheet, SPREADSHEET_ACCEPT, SpreadsheetError } from '@/lib/spreadsheet';

/** A file read into rows: its name and its first sheet. */
export interface ReadFile {
  name: string;
  table: string[][];
}

/**
 * Choose an Excel or CSV file (read in the browser, nothing is sent yet), or download the template to fill in.
 * A file that cannot be read says why.
 */
export function SpreadsheetPicker({
  file,
  onFile,
  onTemplate,
}: {
  file: ReadFile | null;
  onFile: (file: ReadFile) => void;
  onTemplate: () => void;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function read(chosen: File) {
    setBusy(true);
    setError(null);
    try {
      onFile({ name: chosen.name, table: await readSpreadsheet(chosen) });
    } catch (problem) {
      // The alert shows it in the app's language.
      setError(problem instanceof SpreadsheetError ? problem.message : 'Choose an Excel (.xlsx) or CSV file.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack gap="2">
      <HStack gap="2" flexWrap="wrap">
        <input
          ref={input}
          type="file"
          hidden
          accept={SPREADSHEET_ACCEPT}
          aria-label={t('import.chooseFile')}
          data-testid="spreadsheet-input"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = '';
            if (chosen) void read(chosen);
          }}
        />
        <Button loading={busy} onClick={() => input.current?.click()} fontWeight="bold">
          <FileSpreadsheet />
          {file ? t('import.chooseAnother') : t('import.chooseFile')}
        </Button>
        <Button variant="outline" onClick={onTemplate}>
          <Download />
          {t('import.template')}
        </Button>
      </HStack>
      {file && (
        <Text fontSize="sm" color="fg.muted">
          {t('import.fileName', { name: file.name })}
        </Text>
      )}
      <ErrorAlert message={error} />
    </Stack>
  );
}

export interface PreviewRow {
  row: number;
  cells: ReactNode[];
  /** Messages already in the app's language; none = ready. */
  problems: string[];
  /** Shown instead of "Ready" for a row that is fine but left out (e.g. already in the POS). */
  note?: string;
}

/** The rows of a file as they will be saved, each with its check: ready, left out, or what to fix. */
export function ImportPreview({ headings, rows }: { headings: string[]; rows: PreviewRow[] }) {
  const t = useT();
  return (
    <Box borderWidth="1px" borderColor="border.muted" borderRadius="xl" overflow="hidden">
      <Table.ScrollArea maxHeight="96">
        <Table.Root size="sm" stickyHeader>
          <Table.Header>
            <Table.Row background="bg.muted">
              <Table.ColumnHeader>{t('import.row')}</Table.ColumnHeader>
              {headings.map((heading) => (
                <Table.ColumnHeader key={heading} whiteSpace="nowrap">
                  {heading}
                </Table.ColumnHeader>
              ))}
              <Table.ColumnHeader minWidth="40">{t('import.status')}</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map((row) => (
              <Table.Row key={row.row} data-testid="import-row" background={row.problems.length ? 'red.subtle' : undefined}>
                <Table.Cell color="fg.muted">{row.row}</Table.Cell>
                {row.cells.map((cell, index) => (
                  <Table.Cell key={index} whiteSpace="nowrap">
                    {cell}
                  </Table.Cell>
                ))}
                <Table.Cell fontSize="xs" minWidth="64" whiteSpace="normal">
                  {row.problems.length > 0 ? (
                    <Stack gap="0.5" color="red.fg">
                      {row.problems.map((problem) => (
                        <Text key={problem}>{problem}</Text>
                      ))}
                    </Stack>
                  ) : (
                    <Text color={row.note ? 'fg.muted' : 'green.fg'} fontWeight="medium">
                      {row.note ?? t('import.ok')}
                    </Text>
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
    </Box>
  );
}
