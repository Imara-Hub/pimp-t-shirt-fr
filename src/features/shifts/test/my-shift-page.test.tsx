import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { openShift } from '@/features/sales/test/fixtures';
import { translatorFor } from '@/lib/i18n/i18n';
import { renderWithProviders } from '@/test/render';
import { CloseShiftDocument, MyShiftDocument, OpenShiftDocument } from '../documents';
import { MyShiftPage } from '../my-shift-page';
import { differenceLabel } from '../shift';

const myShift = (shift: ReturnType<typeof openShift> | null): MockLink.MockedResponse => ({
  request: { query: MyShiftDocument },
  result: { data: { myShift: shift } },
});

const user = () => userEvent.setup();

it('labels a counted drawer as right, over or short', () => {
  const t = translatorFor('en');
  expect(differenceLabel(t, 0)).toBe('Exactly right');
  expect(differenceLabel(t, 2_000)).toBe('Over by TZS 2,000');
  expect(differenceLabel(t, -1_500)).toBe('Short by TZS 1,500');
});

describe('MyShiftPage', () => {
  it('opens a shift with the cash in the drawer', async () => {
    const opened = vi.fn(() => ({ data: { openShift: openShift() } }));
    renderWithProviders(<MyShiftPage />, [
      myShift(null),
      { request: { query: OpenShiftDocument, variables: { input: { openingFloat: 50_000 } } }, result: opened },
      myShift(openShift()),
    ]);
    const u = user();
    await u.type(await screen.findByLabelText('Cash in the drawer'), '50000');
    await u.click(screen.getByRole('button', { name: 'Open shift' }));

    expect(await screen.findByText('Shift open')).toBeDefined();
    expect(opened).toHaveBeenCalled();
  });

  it('shows what was taken and closes with the counted cash, warning when short', async () => {
    const shift = openShift({
      salesCount: 2,
      expectedCash: 60_000,
      takings: openShift().takings.map((t) => ({ ...t, amount: t.method === 'CASH' ? 10_000 : t.method === 'MPESA' ? 20_000 : 0 })),
    });
    const closed = vi.fn(() => ({
      data: { closeShift: { ...shift, status: 'CLOSED' as const, countedCash: 58_500, cashDifference: -1_500 } },
    }));
    renderWithProviders(<MyShiftPage />, [
      myShift(shift),
      {
        request: { query: CloseShiftDocument, variables: { id: shift.id, input: { countedCash: 58_500, note: '' } } },
        result: closed,
      },
      myShift(null),
    ]);
    const u = user();
    expect((await screen.findAllByTestId('shift-taking')).map((row) => row.textContent)).toEqual([
      'CashTZS 10,000',
      'M-PesaTZS 20,000',
    ]);
    await u.click(screen.getByRole('button', { name: 'Close shift' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('The drawer should hold TZS 60,000.')).toBeDefined();
    await u.type(within(dialog).getByLabelText('Cash counted in the drawer'), '58500');
    expect(within(dialog).getByText('Short by TZS 1,500')).toBeDefined();
    await u.click(within(dialog).getByRole('button', { name: 'Close shift' }));

    await waitFor(() => expect(closed).toHaveBeenCalled());
    expect(await screen.findByText('Open your shift')).toBeDefined();
  });
});
