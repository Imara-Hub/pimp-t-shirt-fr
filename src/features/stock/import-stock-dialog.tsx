'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, HStack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { TextField } from '@/components/form/fields';
import { ImportPreview, SpreadsheetPicker, type ReadFile } from '@/components/spreadsheet-import';
import { notifySaved } from '@/components/toaster';
import { ColourDot } from '@/features/catalogue/colours-field';
import { ProductsDocument } from '@/features/catalogue/documents';
import type { RowProblem } from '@/features/catalogue/import-products';
import { colourHex } from '@/lib/colours';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useMessage, useT } from '@/lib/i18n/i18n';
import { formatAmount } from '@/lib/money';
import { downloadCsv } from '@/lib/spreadsheet';
import { SIZES } from '@/lib/validation/catalogue';
import { LowStockDocument, ReceiveDeliveriesDocument, StockDocument } from './documents';
import { readStockList, stockTemplate } from './import-stock';

/**
 * A stock list from Excel or CSV: every product, colour and size that arrived, read in the browser, checked row by
 * row in a preview, then added all or nothing (one delivery per product, like Receive stock).
 */
export function ImportStockDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const translated = useMessage();
  const products = useQuery(ProductsDocument, { fetchPolicy: 'cache-and-network' }).data?.products;
  const [file, setFile] = useState<ReadFile | null>(null);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [serverProblems, setServerProblems] = useState<Record<number, string>>({});
  const [save, { loading }] = useMutation(ReceiveDeliveriesDocument, { refetchQueries: [StockDocument, LowStockDocument] });

  const list = file && products ? readStockList(file.table, products) : null;
  const say = (problem: RowProblem) => t(problem.key as Parameters<typeof t>[0], problem.values);
  const blocked = list?.rows.filter((row) => row.problems.length > 0) ?? [];

  function choose(read: ReadFile) {
    setFile(read);
    setFormError(null);
    setServerProblems({});
  }

  async function submit() {
    if (!list) return;
    if (blocked.length > 0) return setFormError(t('import.fixFirst', { count: blocked.length }));
    if (list.deliveries.length === 0) return setFormError(t('import.noStockRows'));
    setFormError(null);
    try {
      await save({ variables: { input: { deliveries: list.deliveries, note: note.trim() || null } } });
      notifySaved(t('importStock.done', { count: formatAmount(list.shirts) }));
      onClose();
    } catch (error) {
      const readable = readGraphQLError(error);
      const byRow: Record<number, string> = {};
      for (const [path, message] of Object.entries(readable.fieldErrors)) {
        const match = /^deliveries\.(\d+)(?:\.colours\.(\d+))?/.exec(path);
        if (!match) continue;
        const rows = list.rowOf[Number(match[1])] ?? [];
        const row = match[2] === undefined ? rows[0] : rows[Number(match[2])];
        if (row !== undefined) byRow[row] ??= translated(message);
      }
      setServerProblems(byRow);
      setFormError(Object.keys(byRow).length > 0 ? t('import.fixFirst', { count: Object.keys(byRow).length }) : readable.message);
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('importStock.title')}
      description={t('importStock.hint')}
      submitLabel={t('importStock.submit', { count: formatAmount(list?.shirts ?? 0) })}
      loading={loading}
      formError={formError}
      onSubmit={submit}
      size="xl"
    >
      <SpreadsheetPicker file={file} onFile={choose} onTemplate={() => downloadCsv('stock-template.csv', stockTemplate(products ?? []))} />
      {list && list.missing.length > 0 && (
        <Text color="red.fg" fontSize="sm">
          {t('import.missingColumns', { columns: list.missing.join(', ') })}
        </Text>
      )}
      {list && list.rows.length > 0 && (
        <ImportPreview
          headings={[t('import.colProduct'), t('import.colColour'), ...SIZES]}
          rows={list.rows.map((row) => {
            const server = serverProblems[row.row];
            const count = (size: string) => row.quantities.find((line) => line.size === size)?.quantity;
            return {
              row: row.row,
              cells: [
                row.product ? `${row.product.name} (${row.product.code})` : row.productText,
                <HStack key="colour" gap="2">
                  <ColourDot hex={colourHex(row.colour)} size="3" />
                  <Text>{row.colour}</Text>
                  {row.newColour && (
                    <Badge size="sm" colorPalette="blue">
                      {t('importStock.newColour')}
                    </Badge>
                  )}
                </HStack>,
                ...SIZES.map((size) => (count(size) ? formatAmount(count(size) ?? 0) : '—')),
              ],
              problems: [...row.problems.map(say), ...(server ? [server] : [])],
            };
          })}
        />
      )}
      {list && list.rows.length > 0 && (
        <TextField label={t('import.note')} name="note" placeholder={t('stock.noteExample')} value={note} onChange={setNote} />
      )}
    </FormDialog>
  );
}
