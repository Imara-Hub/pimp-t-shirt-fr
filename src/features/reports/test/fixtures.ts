import type { ReportQuery } from '@/gql/graphql';
import { shopToday } from '@/lib/time';

const today = shopToday();

/** A report for today: two till sales (one refunded), print orders, a cash-up 1,000 short. */
export const report: ReportQuery['report'] = {
  from: today,
  to: today,
  money: { salesCount: 2, tillSales: 45_000, tillRefunds: 15_000, printPayments: 208_000, printRefunds: 52_000, total: 186_000 },
  days: [{ date: today, salesCount: 2, tillNet: 30_000, printNet: 156_000, total: 186_000 }],
  byMethod: [
    { method: 'CASH', amount: 134_000 },
    { method: 'MPESA', amount: 52_000 },
  ],
  margin: { revenue: 134_000, cost: 56_500, profit: 77_500 },
  shirtsSold: 6,
  printOrdersTaken: 1,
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
