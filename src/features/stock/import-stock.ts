import type { ProductDeliveryInput, Size } from '@/gql/graphql';
import type { RowProblem } from '@/features/catalogue/import-products';
import { productNameKey } from '@/features/catalogue/import-products';
import { colourHex, listedColour } from '@/lib/colours';
import { findColumns, readWholeNumber } from '@/lib/spreadsheet';
import { colourKey, DEFAULT_HEX, SIZES } from '@/lib/validation/catalogue';
import { MAX_STOCK_QUANTITY } from '@/lib/validation/stock';

export const STOCK_COLUMNS = {
  product: { names: ['Product', 'T-shirt', 'Code', 'Bidhaa', 'Fulana'], required: true },
  colour: { names: ['Colour', 'Color', 'Rangi'], required: true },
  S: { names: ['S'], required: false },
  M: { names: ['M'], required: false },
  L: { names: ['L'], required: false },
  XL: { names: ['XL'], required: false },
  XXL: { names: ['XXL', '2XL'], required: false },
  XXXL: { names: ['XXXL', '3XL'], required: false },
} as const;

export interface StockProduct {
  id: string;
  name: string;
  code: string;
  colours: readonly { name: string; key: string; hex: string | null }[];
}

/** One row of a stock list, read and checked. `row` is its row number in the file (headings are row 1). */
export interface StockImportRow {
  row: number;
  product: StockProduct | null;
  /** As written in the file, for a row whose product is not found. */
  productText: string;
  colour: string;
  /** A colour the product does not have yet: receiving it adds it. */
  newColour: boolean;
  quantities: { size: Size; quantity: number }[];
  problems: RowProblem[];
}

export interface StockList {
  rows: StockImportRow[];
  missing: string[];
  /** Ready for receiveDeliveries: one per product, in the order they first appear. */
  deliveries: ProductDeliveryInput[];
  /** The file row of deliveries[i].colours[j], to place an error the server names. */
  rowOf: number[][];
  shirts: number;
}

/**
 * Reads a stock list: one row per product colour, a column per size. The product is its code (RN1) or its name.
 * Rows with no counts are skipped (e.g. the colours of a template left blank). Missing columns stop it.
 */
export function readStockList(table: readonly (readonly string[])[], products: readonly StockProduct[]): StockList {
  const [headings = [], ...lines] = table;
  const { at, missing } = findColumns(headings, STOCK_COLUMNS);
  const sizeColumns = SIZES.filter((size) => at[size] >= 0);
  if (missing.length === 0 && sizeColumns.length === 0) missing.push('S, M, L, XL, XXL, XXXL');
  const empty: StockList = { rows: [], missing, deliveries: [], rowOf: [], shirts: 0 };
  if (missing.length > 0) return empty;

  const byCode = new Map(products.map((product) => [product.code.toUpperCase(), product]));
  const byName = new Map(products.map((product) => [productNameKey(product.name), product]));
  const seen = new Set<string>();
  const rows: StockImportRow[] = [];

  lines.forEach((line, index) => {
    const cell = (column: keyof typeof STOCK_COLUMNS) => (at[column] >= 0 ? (line[at[column]] ?? '').trim() : '');
    const problems: RowProblem[] = [];
    const quantities: { size: Size; quantity: number }[] = [];
    for (const size of sizeColumns) {
      const value = readWholeNumber(cell(size));
      if (value === 'invalid') problems.push({ key: 'import.badCount', values: { size } });
      else if (value !== null && value > MAX_STOCK_QUANTITY) problems.push({ key: 'import.countTooBig', values: { size } });
      else if (value) quantities.push({ size, quantity: value });
    }
    // A row with no counts and nothing wrong is a colour that did not arrive.
    if (quantities.length === 0 && problems.length === 0) return;

    const productText = cell('product');
    const product = byCode.get(productText.toUpperCase()) ?? byName.get(productNameKey(productText)) ?? null;
    if (!productText) problems.push({ key: 'import.noProduct' });
    else if (!product) problems.push({ key: 'import.unknownProduct', values: { name: productText } });

    const written = cell('colour').replace(/\s+/g, ' ');
    const key = colourKey(written);
    const known = product?.colours.find((colour) => colour.key === key);
    const colour = known?.name ?? listedColour(written)?.name ?? written;
    if (key === '') problems.push({ key: 'import.noColour' });
    else if (colour.length > 30) problems.push({ key: 'import.colourTooLong' });
    else if (product && seen.has(`${product.id}:${key}`)) problems.push({ key: 'import.rowTwice' });
    if (product && key) seen.add(`${product.id}:${key}`);

    rows.push({ row: index + 2, product, productText, colour, newColour: Boolean(product && key && !known), quantities, problems });
  });

  const deliveries: ProductDeliveryInput[] = [];
  const rowOf: number[][] = [];
  if (rows.every((row) => row.problems.length === 0)) {
    const place = new Map<string, number>();
    for (const row of rows) {
      if (!row.product) continue;
      let index = place.get(row.product.id);
      if (index === undefined) {
        index = deliveries.push({ productId: row.product.id, colours: [] }) - 1;
        rowOf.push([]);
        place.set(row.product.id, index);
      }
      deliveries[index]?.colours.push({
        colour: row.colour,
        hex: row.newColour ? (colourHex(row.colour) ?? DEFAULT_HEX) : null,
        quantities: row.quantities,
      });
      rowOf[index]?.push(row.row);
    }
  }
  const shirts = rows.reduce((sum, row) => sum + row.quantities.reduce((n, line) => n + line.quantity, 0), 0);
  return { rows, missing: [], deliveries, rowOf, shirts };
}

/** The template: every colour of every product, counts left blank to fill in. */
export function stockTemplate(products: readonly StockProduct[]): string[][] {
  const lines = products.flatMap((product) =>
    (product.colours.length ? product.colours : [{ name: '' }]).map((colour) => [product.code, product.name, colour.name, '', '', '', '', '', '']),
  );
  return [['Product', 'Product name', 'Colour', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'], ...lines];
}
