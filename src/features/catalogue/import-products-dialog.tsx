'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { ImportPreview, SpreadsheetPicker, type ReadFile } from '@/components/spreadsheet-import';
import { notifySaved } from '@/components/toaster';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useMessage, useT } from '@/lib/i18n/i18n';
import { formatAmount } from '@/lib/money';
import { downloadCsv } from '@/lib/spreadsheet';
import { CategoriesDocument, ImportProductsDocument, ProductsDocument } from './documents';
import { productTemplate, readProductList, type RowProblem } from './import-products';

/**
 * Many products at once from an Excel or CSV list: read in the browser, checked row by row in a preview, then
 * saved all or nothing. Names already in the POS are skipped, never changed.
 */
export function ImportProductsDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const translated = useMessage();
  const categories = useQuery(CategoriesDocument, { variables: { includeInactive: true }, fetchPolicy: 'cache-and-network' }).data
    ?.categories;
  const products = useQuery(ProductsDocument, { variables: { includeInactive: true }, fetchPolicy: 'cache-and-network' }).data
    ?.products;
  const [file, setFile] = useState<ReadFile | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  // Problems the server found, by file row.
  const [serverProblems, setServerProblems] = useState<Record<number, string>>({});
  const [save, { loading }] = useMutation(ImportProductsDocument, { refetchQueries: [ProductsDocument] });

  const list =
    file && categories && products
      ? readProductList(file.table, { categories, existingNames: products.map((product) => product.name) })
      : null;
  const say = (problem: RowProblem) => t(problem.key as Parameters<typeof t>[0], problem.values);
  const toSend = list?.rows.filter((row) => !row.existing && row.input) ?? [];
  const blocked = list?.rows.filter((row) => !row.existing && row.problems.length > 0) ?? [];

  function choose(read: ReadFile) {
    setFile(read);
    setFormError(null);
    setServerProblems({});
  }

  async function submit() {
    if (!list) return;
    if (blocked.length > 0) return setFormError(t('import.fixFirst', { count: blocked.length }));
    if (toSend.length === 0) return setFormError(t('import.nothingNew'));
    setFormError(null);
    try {
      const result = await save({ variables: { input: { products: toSend.flatMap((row) => (row.input ? [row.input] : [])) } } });
      const done = result.data?.importProducts;
      const skipped = list.rows.filter((row) => row.existing).length + (done?.skipped.length ?? 0);
      notifySaved(
        t('importProducts.done', { count: formatAmount(done?.created.length ?? 0) }),
        skipped > 0 ? t('importProducts.doneSkipped', { skipped: formatAmount(skipped) }) : undefined,
      );
      onClose();
    } catch (error) {
      const readable = readGraphQLError(error);
      const byRow: Record<number, string> = {};
      for (const [path, message] of Object.entries(readable.fieldErrors)) {
        const index = /^products\.(\d+)/.exec(path)?.[1];
        const row = index === undefined ? undefined : toSend[Number(index)]?.row;
        if (row !== undefined) byRow[row] ??= translated(message);
      }
      setServerProblems(byRow);
      setFormError(Object.keys(byRow).length > 0 ? t('import.fixFirst', { count: Object.keys(byRow).length }) : readable.message);
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('importProducts.title')}
      description={t('importProducts.hint')}
      submitLabel={t('importProducts.submit', { count: formatAmount(toSend.length) })}
      loading={loading}
      formError={formError}
      onSubmit={submit}
      size="xl"
    >
      <SpreadsheetPicker
        file={file}
        onFile={choose}
        onTemplate={() => downloadCsv('products-template.csv', productTemplate(categories?.find((c) => c.active)?.name ?? 'Plain'))}
      />
      {list && list.missing.length > 0 && (
        <Text color="red.fg" fontSize="sm">
          {t('import.missingColumns', { columns: list.missing.join(', ') })}
        </Text>
      )}
      {list && list.rows.length > 0 && (
        <ImportPreview
          headings={[t('import.colName'), t('import.colType'), t('import.colCategory'), t('import.colColours'), t('import.colPrice'), t('import.colCost')]}
          rows={list.rows.map((row) => {
            const server = serverProblems[row.row];
            return {
              row: row.row,
              cells: [row.raw.name, row.raw.type, row.raw.category, row.raw.colours, row.raw.price, row.raw.cost],
              problems: row.existing ? [] : [...row.problems.map(say), ...(server ? [server] : [])],
              ...(row.existing ? { note: t('import.skipped') } : {}),
            };
          })}
        />
      )}
    </FormDialog>
  );
}
