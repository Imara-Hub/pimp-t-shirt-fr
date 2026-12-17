import type { MockLink } from '@apollo/client/testing';
import { GraphQLError } from 'graphql';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Role } from '@/gql/graphql';
import { meMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';
import { RefundSaleDocument, SalesDocument } from '../documents';
import { SalesPage } from '../sales-page';
import { sale } from './fixtures';

const salesMock: MockLink.MockedResponse = {
  request: { query: SalesDocument, variables: { filter: { status: null }, first: 50, after: null } },
  result: { data: { sales: { __typename: 'SalePage', items: [sale()], nextCursor: null } } },
};

function render(role: Role, mocks: MockLink.MockedResponse[] = []) {
  renderWithProviders(<SalesPage />, [meMock(role), salesMock, ...mocks]);
}

const user = () => userEvent.setup();
const REFUND = { __typename: 'SaleRefund' as const, reason: 'Wrong size', actorName: 'Baraka', refundedAt: '2026-12-17T08:00:00.000Z' };
const refundRequest = { query: RefundSaleDocument, variables: { id: 'sale-1', input: { reason: 'Wrong size' } } };

describe('SalesPage', () => {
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
    render('MANAGER', [{ request: refundRequest, result: refunded }]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Open S-000001' }));
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Refund' }));
    const confirm = await screen.findByRole('dialog', { name: 'Refund S-000001?' });
    await u.type(within(confirm).getByLabelText('Why'), 'Wrong size');
    await u.click(within(confirm).getByRole('button', { name: 'Refund' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(refunded).toHaveBeenCalled();
    expect(within(screen.getByTestId('sale-row')).getByText('Refunded')).toBeDefined();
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
