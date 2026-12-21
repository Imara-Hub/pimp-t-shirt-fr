import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openShift } from '@/features/sales/test/fixtures';
import { MyShiftDocument } from '@/features/shifts/documents';
import { PAYMENT_METHODS } from '@/lib/payments';
import { renderWithProviders } from '@/test/render';
import { CashierToday } from '../cashier-today';

const myShift = (shift: ReturnType<typeof openShift> | null) => ({ request: { query: MyShiftDocument }, result: { data: { myShift: shift } } });

describe('CashierToday', () => {
  it("shows the cashier's sales and takings so far today", async () => {
    const takings = PAYMENT_METHODS.map((method) => ({ __typename: 'PaymentTotal' as const, method, amount: method === 'CASH' ? 30_000 : 0 }));
    renderWithProviders(<CashierToday />, [myShift(openShift({ salesCount: 2, takings, expectedCash: 30_000 }))]);

    expect(await screen.findAllByTestId('shift-taking')).toHaveLength(1);
    expect(screen.getByTestId('shift-taking').textContent).toBe('CashTZS 30,000');
    expect(screen.getByText('Expected cash in drawer')).toBeDefined();
  });

  it('starts from 0 before the first sale of the day', async () => {
    renderWithProviders(<CashierToday />, [myShift(null)]);
    expect(await screen.findByText('Nothing sold yet today. Each day starts from 0.')).toBeDefined();
  });
});
