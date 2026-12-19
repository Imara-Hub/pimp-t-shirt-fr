import type { DateFormat, Translate } from '@/lib/i18n/i18n';
import type { Sale } from './cart';

/**
 * One cell: quoted, with quotes doubled. Text a spreadsheet would run as a formula (=, +, -, @, tab, return) gets a
 * leading apostrophe, so a customer name typed at the till can never run anything when the file is opened.
 */
function cell(value: string | number): string {
  const text = String(value);
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** The sales as a CSV file for Excel: one row a sale, money in whole TZS, times in shop time, in the chosen language. */
export function salesCsv(sales: readonly Sale[], t: Translate, dates: DateFormat): string {
  const header = [
    t('col.number'),
    t('col.time'),
    t('col.cashier'),
    t('col.customer'),
    t('field.phone'),
    t('col.shirts'),
    t('col.paidBy'),
    t('sales.csvTotal'),
    t('common.status'),
  ];
  const rows = sales.map((sale) => [
    sale.number,
    dates.time(sale.createdAt),
    sale.cashierName,
    sale.customer?.name ?? '',
    sale.customer?.phone ?? '',
    sale.lines.reduce((sum, line) => sum + line.quantity, 0),
    [...new Set(sale.payments.map((payment) => t(`payment.${payment.method}`)))].join(' + '),
    sale.total,
    t(`sales.${sale.status}`),
  ]);
  // The byte-order mark tells Excel the file is UTF-8, so Swahili and names with accents open right.
  return `\uFEFF${[header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
