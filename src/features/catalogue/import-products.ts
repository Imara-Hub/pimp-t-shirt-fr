import type { CreateProductInput, ProductType } from '@/gql/graphql';
import { colourHex, listedColour } from '@/lib/colours';
import { findColumns, headingKey, readWholeNumber } from '@/lib/spreadsheet';
import { colourKey, DEFAULT_HEX, MAX_COLOURS, PRODUCT_TYPES } from '@/lib/validation/catalogue';

/** A problem with one row, as a message key (import.*) and its values, shown in the app's language. */
export interface RowProblem {
  key: string;
  values?: Record<string, string | number>;
}

/** One row of a product list, read and checked. `row` is its row number in the file (headings are row 1). */
export interface ProductImportRow {
  row: number;
  name: string;
  /** The row's cells as written, to show in the preview. */
  raw: Record<keyof typeof PRODUCT_COLUMNS, string>;
  /** Set when the row is fine; sent to importProducts. */
  input: CreateProductInput | null;
  /** A product of this name is already in the POS: it is skipped. */
  existing: boolean;
  problems: RowProblem[];
}

export const PRODUCT_COLUMNS = {
  name: { names: ['Name', 'Jina'], required: true },
  type: { names: ['Type', 'Aina'], required: true },
  category: { names: ['Category', 'Kundi', 'Kategoria'], required: true },
  colours: { names: ['Colours', 'Colors', 'Colour', 'Color', 'Rangi'], required: true },
  price: { names: ['Price', 'Bei'], required: true },
  cost: { names: ['Cost', 'Gharama', 'Bei ya kununua'], required: true },
  lowStockLevel: { names: ['Low stock level', 'Low stock', 'Kiwango cha chini'], required: false },
} as const;

/** The low-stock level of a row that leaves it blank. */
export const DEFAULT_LOW_STOCK_LEVEL = 5;

/** How a type may be written: its value, its English and Swahili names, its code start. */
const TYPE_NAMES: Record<ProductType, readonly string[]> = {
  ROUND_NECK: ['ROUND_NECK', 'Round neck', 'Round', 'Shingo ya duara', 'RN'],
  POLO: ['POLO', 'Polo', 'PL'],
  V_NECK: ['V_NECK', 'V-neck', 'V neck', 'Shingo ya V', 'VN'],
  OVERSIZED: ['OVERSIZED', 'Oversized', 'Fulana pana', 'OV'],
};

function readType(cell: string): ProductType | null {
  const key = headingKey(cell);
  return PRODUCT_TYPES.find((type) => TYPE_NAMES[type].some((name) => headingKey(name) === key)) ?? null;
}

/** A product name as compared with those in the POS (as the server does): case and spaces aside. */
export function productNameKey(name: string): string {
  return name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export interface ProductImportContext {
  categories: readonly { id: string; name: string; active: boolean }[];
  /** Every product in the POS, switched off ones too. */
  existingNames: readonly string[];
}

/**
 * Reads a product list: headings in the first row (English or Swahili), one product per row. Colours are separated
 * by commas, each a listed colour (its swatch comes with it) or any other name. Missing columns stop it.
 */
export function readProductList(
  table: readonly (readonly string[])[],
  { categories, existingNames }: ProductImportContext,
): { rows: ProductImportRow[]; missing: string[] } {
  const [headings = [], ...lines] = table;
  const { at, missing } = findColumns(headings, PRODUCT_COLUMNS);
  if (missing.length > 0) return { rows: [], missing };
  const existing = new Set(existingNames.map(productNameKey));
  const categoryByKey = new Map(categories.map((category) => [headingKey(category.name), category]));
  const seen = new Set<string>();

  const rows = lines.map((line, index): ProductImportRow => {
    const cell = (column: keyof typeof PRODUCT_COLUMNS) => (at[column] >= 0 ? (line[at[column]] ?? '').trim() : '');
    const problems: RowProblem[] = [];
    const name = cell('name').replace(/\s+/g, ' ');
    if (!name) problems.push({ key: 'import.noName' });
    else if (name.length > 80) problems.push({ key: 'import.nameTooLong' });
    const key = productNameKey(name);
    if (name && seen.has(key)) problems.push({ key: 'import.nameTwice' });
    seen.add(key);

    const type = readType(cell('type'));
    if (!type) problems.push({ key: 'import.badType', values: { value: cell('type') } });

    const category = categoryByKey.get(headingKey(cell('category')));
    if (!cell('category')) problems.push({ key: 'import.noCategory' });
    else if (!category) problems.push({ key: 'import.unknownCategory', values: { name: cell('category') } });
    else if (!category.active) problems.push({ key: 'import.categoryOff', values: { name: category.name } });

    const colourNames = cell('colours')
      .split(/[,;/\n]/)
      .map((colour) => colour.trim().replace(/\s+/g, ' '))
      .filter((colour) => colourKey(colour) !== '');
    const colourKeys = new Set(colourNames.map(colourKey));
    if (colourNames.length === 0) problems.push({ key: 'import.noColours' });
    else if (colourKeys.size < colourNames.length) problems.push({ key: 'import.colourTwice' });
    else if (colourNames.length > MAX_COLOURS) problems.push({ key: 'import.tooManyColours', values: { max: MAX_COLOURS } });
    else if (colourNames.some((colour) => colour.length > 30)) problems.push({ key: 'import.colourTooLong' });

    const money = (column: 'price' | 'cost') => {
      const value = readWholeNumber(cell(column));
      if (value === null) problems.push({ key: column === 'price' ? 'import.noPrice' : 'import.noCost' });
      else if (value === 'invalid') problems.push({ key: column === 'price' ? 'import.badPrice' : 'import.badCost' });
      return typeof value === 'number' ? value : 0;
    };
    const price = money('price');
    const cost = money('cost');
    const low = readWholeNumber(cell('lowStockLevel'));
    if (low === 'invalid') problems.push({ key: 'import.badLowStock' });

    const ok = problems.length === 0 && type && category;
    return {
      row: index + 2,
      name,
      raw: {
        name: cell('name'),
        type: cell('type'),
        category: cell('category'),
        colours: cell('colours'),
        price: cell('price'),
        cost: cell('cost'),
        lowStockLevel: cell('lowStockLevel'),
      },
      existing: name !== '' && existing.has(key),
      problems,
      input: ok
        ? {
            name,
            type,
            categoryId: category.id,
            colours: colourNames.map((colour) => {
              const spelled = listedColour(colour)?.name ?? colour;
              return { name: spelled, hex: colourHex(spelled) ?? DEFAULT_HEX };
            }),
            price,
            cost,
            lowStockLevel: typeof low === 'number' ? low : DEFAULT_LOW_STOCK_LEVEL,
          }
        : null,
    };
  });
  return { rows, missing: [] };
}

/** The template: headings and two example rows. */
export function productTemplate(categoryName: string): string[][] {
  return [
    ['Name', 'Type', 'Category', 'Colours', 'Price', 'Cost', 'Low stock level'],
    ['Classic round neck', 'Round neck', categoryName, 'Black, White, Navy blue', '15000', '8000', '5'],
    ['Club polo', 'Polo', categoryName, 'White, Red', '25000', '14000', ''],
  ];
}
