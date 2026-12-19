import type { MockLink } from '@apollo/client/testing';
import { GraphQLError } from 'graphql';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { presetRanges, rangeMoments } from '@/features/reports/ranges';
import type { Role, SaleFilter } from '@/gql/graphql';
import { translatorFor } from '@/lib/i18n/i18n';
import { shopToday } from '@/lib/time';
import { choose } from '@/test/choose';
import { meMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';
import { RefundSaleDocument, SalesDocument, SalesSummaryDocument } from '../documents';
import { SalesPage } from '../sales-page';
import { sale } from './fixtures';

const ALL: SaleFilter = { status: null, cashierId: null };

function salesMock(filter: SaleFilter, items = [sale()]): MockLink.MockedResponse {
  return {
    request: { query: SalesDocument, variables: { filter, first: 25, offset: 0 } },
    result: { data: { sales: { __typename: 'SalePage', items, total: items.length } } },
  };
}

function summaryMock(filter: SaleFilter, completedCount: number, completedTotal: number): MockLink.MockedResponse {
  return {
    request: { query: SalesSummaryDocument, variables: { filter } },
    result: {
      data: {
        salesSummary: {
          __typename: 'SalesSummary',
          completedCount,
          completedTotal,
          shirtsSold: completedCount * 2,
          refundedCount: 1,
          refundedTotal: 15_000,
        },
      },
    },
  };
}

function render(role: Role, mocks: MockLink.MockedResponse[] = []) {
  renderWithProviders(<SalesPage />, [meMock(role), salesMock(ALL), summaryMock(ALL, 1, 30_000), ...mocks]);
}

const user = () => userEvent.setup();
const REFUND = { __typename: 'SaleRefund' as const, reason: 'Wrong size', actorName: 'Baraka', refundedAt: '2026-12-17T08:00:00.000Z' };
const refundRequest = { query: RefundSaleDocument, variables: { id: 'sale-1', input: { reason: 'Wrong size' } } };

describe('SalesPage', () => {
  it('adds up what the filters match, and narrows to a period', async () => {
    const lastWeek = presetRanges(translatorFor('en'), shopToday()).find((preset) => preset.key === 'last7')!.range;
    const week: SaleFilter = { ...ALL, ...rangeMoments(lastWeek) };
    render('MANAGER', [salesMock(week, []), summaryMock(week, 4, 90_000)]);
    expect((await screen.findByTestId('stat-Money taken')).textContent).toBe('TZS 30,000');
    expect(screen.getByText('2 shirts sold')).toBeDefined();
    expect(screen.getByTestId('stat-Refunded').textContent).toBe('TZS 15,000');

    await choose(user(), 'Period', 'Last 7 days');
    await waitFor(() => expect(screen.getByTestId('stat-Money taken').textContent).toBe('TZS 90,000'));
    expect(screen.getByTestId('stat-Average sale').textContent).toBe('TZS 22,500');
    expect(await screen.findByText('No sales yet')).toBeDefined();
  });

  it('narrows to dates typed in the boxes, and the period list says they were chosen by hand', async () => {
    const days: SaleFilter = { ...ALL, from: '2026-12-01T00:00:00+03:00', to: '2026-12-04T00:00:00+03:00' };
    render('MANAGER', [salesMock({ ...ALL, from: days.from }, []), summaryMock({ ...ALL, from: days.from }, 2, 40_000), salesMock(days, []), summaryMock(days, 3, 50_000)]);
    // One refund among the sales shown, as a chip at the top.
    expect((await screen.findByTestId('refunded-chip')).textContent).toBe('1 refunded');
    const u = user();
    await u.type(screen.getByLabelText('From'), '2026-12-01');
    await u.type(screen.getByLabelText('To'), '2026-12-03');
    await waitFor(() => expect(screen.getByTestId('stat-Money taken').textContent).toBe('TZS 50,000'));
    expect(screen.getByRole('combobox', { name: 'Period' }).textContent).toContain('Chosen dates');
  });

  it('searches by sale number or customer once typing stops', async () => {
    const found: SaleFilter = { ...ALL, search: 'asha' };
    render('MANAGER', [salesMock(found, []), summaryMock(found, 0, 0)]);
    await screen.findByTestId('sale-row');
    await user().type(screen.getByLabelText('Search sales'), 'asha');
    expect(await screen.findByText('No sales yet')).toBeDefined();
  });

  it('saves every sale the filters match as a CSV file, a page at a time', async () => {
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:sales');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render('MANAGER', [{ request: { query: SalesDocument, variables: { filter: ALL, first: 200, offset: 0 } }, result: { data: { sales: { __typename: 'SalePage', items: [sale()], total: 1 } } } }]);
    await user().click(await screen.findByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    const text = await createObjectURL.mock.calls[0]![0].text();
    expect(text).toContain('"S-000001"');
    expect(text).toContain('"30000","Completed"');
    click.mockRestore();
    vi.unstubAllGlobals();
  });

  it('opens a sale to show what was sold and how it was paid; a Cashier cannot refund', async () => {
    render('CASHIER');
    await user().click(await screen.findByRole('button', { name: 'Open S-000001' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('2 × Classic round neck · Black · M')).toBeDefined();
    expect(within(dialog).getByText('Cash')).toBeDefined();
    expect(within(dialog).queryByRole('button', { name: 'Refund' })).toBeNull();
  });

  it('lets a Manager refund with a reason, and shows it refunded', async () => {
    const refunded = vi.fn(() => ({
      data: {
        refundSale: sale({
          status: 'REFUNDED',
          refund: REFUND,
        }),
      },
    }));
    render('MANAGER', [{ request: refundRequest, result: refunded }, summaryMock(ALL, 0, 0)]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Open S-000001' }));
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Refund' }));
    const confirm = await screen.findByRole('dialog', { name: 'Refund S-000001?' });
    await u.type(within(confirm).getByLabelText('Why'), 'Wrong size');
    await u.click(within(confirm).getByRole('button', { name: 'Refund' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(refunded).toHaveBeenCalled();
    expect(within(screen.getByTestId('sale-row')).getByText('Refunded')).toBeDefined();
    // The figures are fetched again: the sale now counts as refunded.
    await waitFor(() => expect(screen.getByTestId('stat-Money taken').textContent).toBe('TZS 0'));
  });

  it('explains that a refund needs an open shift', async () => {
    const message = 'Open a shift first: the refund is paid out of your till.';
    render('MANAGER', [
      { request: refundRequest, result: { errors: [new GraphQLError(message, { extensions: { code: 'NO_OPEN_SHIFT' } })] } },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Open S-000001' }));
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Refund' }));
    const confirm = await screen.findByRole('dialog', { name: 'Refund S-000001?' });
    await u.type(within(confirm).getByLabelText('Why'), 'Wrong size');
    await u.click(within(confirm).getByRole('button', { name: 'Refund' }));
    expect(await within(confirm).findByText(message)).toBeDefined();
  });
});
