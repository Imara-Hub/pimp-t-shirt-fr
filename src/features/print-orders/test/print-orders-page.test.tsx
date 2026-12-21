import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Role } from '@/gql/graphql';
import { meMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';
import {
  AddPrintOrderPaymentDocument,
  CancelPrintOrderDocument,
  CollectPrintOrderDocument,
  PrintOrdersDocument,
  PrintOrderSummaryDocument,
} from '../documents';
import { PrintOrdersPage } from '../print-orders-page';
import { printOrder } from './fixtures';

const listMock = (filter: Record<string, unknown>, items = [printOrder()]): MockLink.MockedResponse => ({
  request: { query: PrintOrdersDocument, variables: { filter, first: 25, offset: 0 } },
  result: { data: { printOrders: { __typename: 'PrintOrderPage', items, total: items.length } } },
});
const OPEN_LIST = listMock({ status: 'OPEN', unpaidOnly: null });

const render = (role: Role, mocks: MockLink.MockedResponse[] = []) =>
  renderWithProviders(<PrintOrdersPage />, [meMock(role), OPEN_LIST, ...mocks]);

const user = () => userEvent.setup();
const CANCELLATION = {
  __typename: 'PrintOrderCancellation' as const,
  reason: 'Changed mind',
  actorName: 'Baraka',
  refunds: [],
  cancelledAt: '2026-12-17T09:00:00.000Z',
};

describe('PrintOrdersPage', () => {
  it('sums up the open orders above the list', async () => {
    render('CASHIER', [
      {
        request: { query: PrintOrderSummaryDocument },
        result: {
          data: {
            printOrderSummary: { __typename: 'PrintOrderSummary', openCount: 4, readyCount: 1, lateCount: 2, owingCount: 3, owingTotal: 57_000 },
          },
        },
      },
    ]);
    expect((await screen.findByTestId('stat-Open orders')).textContent).toBe('4');
    await waitFor(() => expect(screen.getByTestId('stat-Still owed').textContent).toBe('TZS 57,000'));
    expect(screen.getByTestId('stat-Ready to collect').textContent).toBe('1');
    expect(screen.getByTestId('stat-Late').textContent).toBe('2');
    expect(screen.getByText('On 3 orders')).toBeDefined();
  });

  it('lists open orders with what is left to pay, and filters to those with a balance', async () => {
    render('CASHIER', [listMock({ status: 'OPEN', unpaidOnly: true })]);
    const row = await screen.findByTestId('print-order-row');
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'P-000001', 'Juma Ally', '2', 'Waiting', '24 Dec 2026', 'TZS 71,000', 'TZS 19,000 to pay', 'Open',
    ]);
    await user().click(screen.getByLabelText('With a balance only'));
    expect(await screen.findByTestId('print-order-row')).toBeDefined();
  });

  it('opens an order and takes the balance; a Cashier cannot cancel', async () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000001');
    const paid = vi.fn(() => ({ data: { addPrintOrderPayment: printOrder({ paid: 71_000, balance: 0 }) } }));
    render('CASHIER', [
      {
        request: {
          query: AddPrintOrderPaymentDocument,
          variables: {
            id: 'po-1',
            input: { clientRequestId: '00000000-0000-4000-8000-000000000001', payments: [{ method: 'CASH', amount: 19_000, reference: null }] },
          },
        },
        result: paid,
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Open P-000001' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Front A4 · Back A4')).toBeDefined();
    expect(within(dialog).queryByRole('button', { name: 'Cancel order' })).toBeNull();
    await u.click(within(dialog).getByRole('button', { name: 'Add payment' }));
    const payDialog = await screen.findByRole('dialog', { name: 'Payment for P-000001' });
    await u.click(within(payDialog).getByRole('button', { name: 'Take payment' }));
    await waitFor(() => expect(paid).toHaveBeenCalled());
    expect(await screen.findByText('Paid in full')).toBeDefined();
  });

  it('shows where the order is in the workshop, and offers no Cancel once printing started', async () => {
    renderWithProviders(<PrintOrdersPage />, [
      meMock('MANAGER'),
      listMock({ status: 'OPEN', unpaidOnly: null }, [printOrder({ stage: 'PRINTING', overdue: true })]),
    ]);
    const row = await screen.findByTestId('print-order-row');
    expect(within(row).getByText('Printing')).toBeDefined();
    expect(within(row).getByText('Overdue')).toBeDefined();
    await user().click(row);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('button', { name: 'Cancel order' })).toBeNull();
  });

  it('hands a ready order over, taking the balance first', async () => {
    const ready = printOrder({ stage: 'READY', uncollected: true });
    const collected = vi.fn(() => ({
      data: {
        collectPrintOrder: {
          ...ready,
          status: 'COLLECTED' as const,
          paid: 71_000,
          balance: 0,
          uncollected: false,
          collected: { __typename: 'PrintOrderCollection' as const, actorName: 'Asha Juma', at: '2026-12-20T09:00:00.000Z' },
        },
      },
    }));
    renderWithProviders(<PrintOrdersPage />, [
      meMock('CASHIER'),
      listMock({ status: 'OPEN', unpaidOnly: null }, [ready]),
      {
        request: {
          query: CollectPrintOrderDocument,
          variables: { id: 'po-1', input: { payments: [{ method: 'CASH', amount: 19_000, reference: null }] } },
        },
        result: collected,
      },
    ]);
    const u = user();
    const row = await screen.findByTestId('print-order-row');
    expect(within(row).getByText('Uncollected')).toBeDefined();
    await u.click(row);
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Collect' }));
    const handOver = await screen.findByRole('dialog', { name: 'Hand over P-000001?' });
    await u.click(within(handOver).getByRole('button', { name: 'Take payment and hand over' }));
    await waitFor(() => expect(collected).toHaveBeenCalled());
    expect(await screen.findByText(/Collected on .*, handed over by Asha Juma\./)).toBeDefined();
  });

  it('lets a Manager cancel with a reason', async () => {
    const cancelled = vi.fn(() => ({
      data: {
        cancelPrintOrder: printOrder({
          status: 'CANCELLED',
          cancellation: CANCELLATION,
        }),
      },
    }));
    render('MANAGER', [
      {
        request: { query: CancelPrintOrderDocument, variables: { id: 'po-1', input: { reason: 'Changed mind' } } },
        result: cancelled,
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Open P-000001' }));
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel order' }));
    const confirm = await screen.findByRole('dialog', { name: 'Cancel P-000001?' });
    expect(within(confirm).getByText(/TZS 52,000 is paid back out of the cashier's drawer/)).toBeDefined();
    await u.type(within(confirm).getByLabelText('Why'), 'Changed mind');
    await u.click(within(confirm).getByRole('button', { name: 'Cancel order' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(cancelled).toHaveBeenCalled();
    expect(within(screen.getByTestId('print-order-row')).getByText('Cancelled')).toBeDefined();
  });
});
