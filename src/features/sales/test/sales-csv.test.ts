import { describe, expect, it } from 'vitest';
import { dateFormatFor, translatorFor } from '@/lib/i18n/i18n';
import { salesCsv } from '../sales-csv';
import { sale } from './fixtures';

const rows = (csv: string) => csv.replace('\uFEFF', '').trim().split('\r\n');

describe('salesCsv', () => {
  it('writes a header and one row a sale, money in whole TZS and times in shop time', () => {
    const csv = salesCsv(
      [
        sale(),
        sale({
          id: 'sale-2',
          number: 'S-000002',
          status: 'REFUNDED',
          customer: { id: 'c1', name: 'Neema "Mama" Joseph', phone: '+255712345678' },
          payments: [
            { method: 'CASH', amount: 10_000, reference: null },
            { method: 'MPESA', amount: 20_000, reference: 'QK1' },
          ],
        }),
      ],
      translatorFor('en'),
      dateFormatFor('en'),
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(rows(csv)).toEqual([
      '"Number","Time","Cashier","Customer","Phone number","Shirts","Paid by","Total (TZS)","Status"',
      '"S-000001","17 Dec 2026, 10:00","Asha Juma","","","2","Cash","30000","Completed"',
      `"S-000002","17 Dec 2026, 10:00","Asha Juma","Neema ""Mama"" Joseph","'+255712345678","2","Cash + M-Pesa","30000","Refunded"`,
    ]);
  });

  it('stops typed-in text from running as a spreadsheet formula', () => {
    const csv = salesCsv(
      [sale({ customer: { id: 'c1', name: '=HYPERLINK("x")', phone: '+255712345678' } })],
      translatorFor('en'),
      dateFormatFor('en'),
    );
    expect(rows(csv)[1]).toContain(`"'=HYPERLINK(""x"")"`);
    // A +255 number is marked the same way, so Excel shows it as typed instead of turning it into a sum.
    expect(rows(csv)[1]).toContain('"\'+255712345678"');
  });
});
