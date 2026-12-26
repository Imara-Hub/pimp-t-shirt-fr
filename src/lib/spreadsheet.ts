import { readSheet } from 'read-excel-file/universal';

/** What the import buttons accept. */
export const SPREADSHEET_ACCEPT = '.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv';

/** A file the import cannot read: not Excel or CSV, empty, or damaged. The message is shown as it is. */
export class SpreadsheetError extends Error {}

/** At most this many rows are read from one file (a header plus the rows). */
const MAX_ROWS = 1_000; // keep the message below in step

/**
 * The first sheet of an Excel file (.xlsx) or a CSV file as rows of trimmed text, empty rows left out. Numbers come
 * as Excel shows them without grouping ("15000"); a date as its day ("2026-03-01").
 */
export async function readSpreadsheet(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase();
  let rows: string[][];
  if (name.endsWith('.csv')) {
    rows = parseCsv(await file.text());
  } else if (name.endsWith('.xlsx')) {
    try {
      const data = await readSheet(file);
      rows = data.map((row) => row.map(cellText));
    } catch {
      throw new SpreadsheetError('This Excel file could not be read. Save it again in Excel and try once more.');
    }
  } else {
    throw new SpreadsheetError('Choose an Excel (.xlsx) or CSV file.');
  }
  const filled = rows.filter((row) => row.some((cell) => cell !== ''));
  if (filled.length < 2) throw new SpreadsheetError('The file has no rows under its headings.');
  if (filled.length > MAX_ROWS) throw new SpreadsheetError('At most 999 rows in one file.');
  return filled;
}

function cellText(cell: string | number | boolean | Date | null): string {
  if (cell === null) return '';
  if (cell instanceof Date) return cell.toISOString().slice(0, 10);
  return String(cell).trim();
}

/**
 * CSV as Excel writes it: quoted cells may hold commas, quotes ("") and line breaks. A file whose first line has more
 * semicolons than commas is read with semicolons (Excel's CSV in many languages).
 */
export function parseCsv(text: string): string[][] {
  const body = text.replace(/^\uFEFF/, '');
  const firstLine = body.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (quoted) {
      if (char === '"' && body[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && body[i + 1] === '\n') i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

/** Rows as CSV that Excel opens with its accents intact (a UTF-8 mark first). */
export function toCsv(rows: readonly (readonly string[])[]): string {
  const quote = (cell: string) => (/[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  return `\uFEFF${rows.map((row) => row.map(quote).join(',')).join('\r\n')}\r\n`;
}

/** Saves a CSV file to the device, e.g. an import template. */
export function downloadCsv(fileName: string, rows: readonly (readonly string[])[]): void {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/** A heading as compared: case, spaces, accents and "(optional)"-style notes do not count. */
export function headingKey(heading: string): string {
  return heading
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\(.*?\)/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

/**
 * Where each wanted column is in the heading row, by any of its names (English or Swahili). Missing required
 * columns are listed by their first name.
 */
export function findColumns<K extends string>(
  headings: readonly string[],
  columns: Record<K, { names: readonly string[]; required: boolean }>,
): { at: Record<K, number>; missing: string[] } {
  const keys = headings.map(headingKey);
  const at = {} as Record<K, number>;
  const missing: string[] = [];
  for (const [column, { names, required }] of Object.entries(columns) as [K, { names: readonly string[]; required: boolean }][]) {
    at[column] = keys.findIndex((key) => names.some((name) => headingKey(name) === key));
    if (at[column] === -1 && required) missing.push(names[0] ?? column);
  }
  return { at, missing };
}

/** A whole number from a cell: "15,000", "15 000", "TZS 15000" and "15000.0" read as 15000. Null when blank. */
export function readWholeNumber(cell: string): number | null | 'invalid' {
  const cleaned = cell.replace(/tzs|tsh/gi, '').replace(/[\s,]/g, '');
  if (cleaned === '') return null;
  if (!/^\d+(\.0+)?$/.test(cleaned)) return 'invalid';
  return Number(cleaned);
}
