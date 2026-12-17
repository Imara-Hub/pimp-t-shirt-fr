import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ReportQuery } from '@/gql/graphql';
import { shopToday } from '@/lib/time';
import { renderWithProviders } from '@/test/render';
import { ReportDocument } from '../documents';
import { ReportsPage } from '../reports-page';

const today = shopToday();

const report: ReportQuery['report'] = {
   from: today,
  to: today,
  money: { salesCount: 2, tillSales: 45_000, tillRefunds: 15_000, printPayments: 208_000, printRefunds: 52_000, total: 186_000 },
  days: [{ date: today, salesCount: 2, tillNet: 30_000, printNet: 156_000, total: 186_000 }],
  byMethod: [
    { method: 'CASH', amount: 134_000 },
    { method: 'MPESA', amount: 52_000 },
  ],
  margin: { revenue: 134_000, cost: 56_500, profit: 77_500 },
  unpaid: {
       count: 1,
    total: 52_000,
    orders: [
      {
               id: 'p2',
        number: 'P-000002',
        balance: 52_000,
        dueDate: '2026-12-20T09:00:00.000Z',
        customer: { id: 'c1', name: 'Juma Said' },
      },
    ],
  },
  stock: { onHand: 12, reserved: 3, available: 9, lowCount: 1, outCount: 0, costValue: 96_000, priceValue: 180_000 },
  shifts: [
    {
           id: 's1',
      userName: 'Asha Juma',
      closedAt: '2026-12-17T15:00:00.000Z',
      expectedCash: 236_000,
      countedCash: 235_000,
      cashDifference: -1_000,
    },
  ],
  cashDifference: -1_000,
};

describe('ReportsPage', () => {
  it("shows today's takings, margin, unpaid orders, stock and the cash-up", async () => {
    renderWithProviders(<ReportsPage />, [
      { request: { query: ReportDocument, variables: { input: { from: today, to: today } } }, result: { data: { report } } },
    ]);
    expect((await screen.findByTestId('stat-Money in')).textContent).toContain('TZS 186,000');
    expect(screen.getByTestId('stat-Till sales').textContent).toContain('TZS 30,000');
    expect(screen.getByTestId('stat-Print orders').textContent).toContain('TZS 156,000');
    expect(screen.getByTestId('stat-Drawers').textContent).toContain('Short by TZS 1,000');
    expect(screen.getByTestId('report-methods').textContent).toMatch(/Cash.*TZS 134,000.*M-Pesa.*TZS 52,000/);
    expect(screen.getByTestId('report-margin').textContent).toContain('TZS 77,500');
    expect(screen.getByText('58%')).toBeTruthy();
    expect(screen.getByTestId('report-unpaid').textContent).toContain('P-000002 · Juma Said');
    expect(screen.getByTestId('report-stock').textContent).toContain('Free to sell9 shirts');
    expect(within(screen.getByTestId('report-shifts')).getByText('Asha Juma')).toBeTruthy();
    // One day needs no day-by-day table.
    expect(screen.queryByTestId('report-days')).toBeNull();
  });
});
