import type { MockLink } from '@apollo/client/testing';
import { GraphQLError } from 'graphql';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MyShiftDocument } from '@/features/shifts/documents';
import { LowStockDocument, StockDocument } from '@/features/stock/documents';
import { variant } from '@/features/stock/test/fixtures';
import type { CreateSaleMutationVariables } from '@/gql/graphql';
import { meMock } from '@/test/mocks';
import { choose } from '@/test/choose';
import { renderWithProviders } from '@/test/render';
import { CreateSaleDocument } from '../documents';
import { SellPage } from '../sell-page';
import { openShift, sale } from './fixtures';

const BLACK_M = variant({ available: 2 });
const many = Number.POSITIVE_INFINITY;

const shiftMock = (shift: ReturnType<typeof openShift> | null): MockLink.MockedResponse => ({
  request: { query: MyShiftDocument },
  result: { data: { myShift: shift } },
  maxUsageCount: many,
});
const stockMock: MockLink.MockedResponse = {
  request: { query: StockDocument, variables: { productId: null, search: null } },
  result: { data: { stock: [BLACK_M] } },
  maxUsageCount: many,
};
const lowStockMock: MockLink.MockedResponse = { request: { query: LowStockDocument }, result: { data: { lowStock: [] } }, maxUsageCount: many };

/** A createSale mock matching any request id, recording the variables it saw. */
function saleMock(seen: CreateSaleMutationVariables[], result: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return {
    request: {
      query: CreateSaleDocument,
      variables: (variables: CreateSaleMutationVariables) => {
        seen.push(variables);
        return true;
      },
    },
    result,
  };
}

const user = () => userEvent.setup();

/** Opens Add shirt, picks the one shirt (its only colour and size are picked for us), sets how many and adds it. */
async function addShirt(u: ReturnType<typeof user>, quantity: number) {
  await u.click(await screen.findByRole('button', { name: 'Add shirt' }));
  const dialog = await screen.findByRole('dialog');
  await choose(u, 'Shirt', /^Classic round neck/, dialog);
  for (let i = 1; i < quantity; i += 1) await u.click(within(dialog).getByRole('button', { name: 'One more' }));
  await u.click(within(dialog).getByRole('button', { name: /^Add to sale/ }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

describe('SellPage', () => {
  it('sells straight away: the shift opens by itself', async () => {
    renderWithProviders(<SellPage />, [meMock('CASHIER'), shiftMock(null), stockMock, lowStockMock]);
    expect(await screen.findByRole('button', { name: 'Add shirt' })).toBeDefined();
    expect(screen.queryByText('Open your shift')).toBeNull();
    expect(screen.getByTestId('on-shelf').textContent).toBe('On the shelf now: 2 shirts ready to sell.');
    // Nothing in the sale yet: the To pay box shows no "0 items" line.
    expect(screen.queryByTestId('to-pay-detail')).toBeNull();
  });

  it("the shirt list says each shirt's code, colours and how many are on the shelf, and can be searched", async () => {
    renderWithProviders(<SellPage />, [meMock('CASHIER'), shiftMock(null), stockMock, lowStockMock]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add shirt' }));
    await u.click(await within(await screen.findByRole('dialog')).findByRole('combobox', { name: 'Shirt' }));
    expect((await screen.findByRole('option', { name: /^Classic round neck/ })).textContent).toContain('RN1 · Black · 2 on the shelf');
    // More shirts may come: the list can always be searched, by name, code or colour.
    await u.type(screen.getByRole('textbox', { name: 'Search…' }), 'navy');
    expect(await screen.findByText('Nothing matches')).toBeDefined();
    await u.clear(screen.getByRole('textbox', { name: 'Search…' }));
    await u.type(screen.getByRole('textbox', { name: 'Search…' }), 'rn1');
    expect(screen.queryByText('Nothing matches')).toBeNull();
    expect(screen.getByRole('option', { name: /^Classic round neck/ })).toBeDefined();
  });

  it('builds a sale, takes cash with change, and shows the receipt', async () => {
    const seen: CreateSaleMutationVariables[] = [];
    renderWithProviders(<SellPage />, [
      meMock('CASHIER'),
      shiftMock(openShift()),
      stockMock,
      lowStockMock,
      saleMock(seen, { data: { createSale: sale() } }),
    ]);
    const u = user();
    await addShirt(u, 2);
    expect(screen.getByTestId('sale-total').textContent).toBe('TZS 30,000');
    expect(screen.getByTestId('to-pay-detail').textContent).toBe('2 items · Walk-in customer');
    expect(screen.getByTestId('cart-line').textContent).toContain('The last ones on the shelf');
    // Both on the shelf are now in the sale, so the dialog has nothing left to offer.
    await u.click(screen.getByRole('button', { name: 'Add shirt' }));
    expect(within(await screen.findByRole('dialog')).getByText('No shirts left on the shelf')).toBeDefined();
    await u.click(screen.getByRole('button', { name: 'Cancel' }));

    // Too little cash says how much is missing; a quick amount fills in what the customer handed over.
    await u.type(screen.getByLabelText('Cash received'), '20000');
    expect(screen.getByText('Not enough cash: TZS 10,000 short')).toBeDefined();
    await u.click(screen.getByRole('button', { name: 'TZS 50,000' }));
    expect(screen.getByTestId('change-due').textContent).toContain('TZS 20,000');
    await u.click(screen.getByRole('button', { name: /Complete sale/ }));

    const receipt = await screen.findByRole('dialog');
    expect(within(receipt).getByText('Sale S-000001')).toBeDefined();
    expect(within(receipt).getByText('TZS 20,000')).toBeDefined();
    expect(seen[0]?.input).toMatchObject({
      lines: [{ variantId: BLACK_M.id, quantity: 2 }],
      payments: [{ method: 'CASH', amount: 30_000, reference: null }],
      customerId: null,
    });
    expect(seen[0]?.input.clientRequestId).toMatch(/^[0-9a-f-]{36}$/);

    await u.click(within(receipt).getByRole('button', { name: 'New sale' }));
    await waitFor(() => expect(screen.getByTestId('sale-total').textContent).toBe('TZS 0'));
  });

  it('splits payment and waits until the amounts add up', async () => {
    const seen: CreateSaleMutationVariables[] = [];
    renderWithProviders(<SellPage />, [
      meMock('CASHIER'),
      shiftMock(openShift()),
      stockMock,
      lowStockMock,
      saleMock(seen, { data: { createSale: sale() } }),
    ]);
    const u = user();
    await addShirt(u, 1);
    await u.click(screen.getByRole('button', { name: 'One more RN1-BLACK-M' }));
    await u.click(screen.getByRole('button', { name: 'Split payment' }));
    const [cashRow, mpesaRow] = screen.getAllByTestId('payment-row');
    await u.type(within(cashRow!).getByLabelText('Amount'), '10000');
    expect(screen.getByText('Enter an amount for each payment, or remove it.')).toBeDefined();
    await u.type(within(mpesaRow!).getByLabelText('Amount'), '15000');
    expect(screen.getByText('TZS 5,000 still to pay.')).toBeDefined();
    expect(screen.getByRole('button', { name: /Complete sale/ })).toHaveProperty('disabled', true);
    await u.clear(within(mpesaRow!).getByLabelText('Amount'));
    await u.type(within(mpesaRow!).getByLabelText('Amount'), '20000');
    await u.type(within(mpesaRow!).getByLabelText('Transaction ID (optional)'), 'QK12');
    await u.click(screen.getByRole('button', { name: /Complete sale/ }));

    await screen.findByRole('dialog');
    expect(seen[0]?.input.payments).toEqual([
      { method: 'CASH', amount: 10_000, reference: null },
      { method: 'MPESA', amount: 20_000, reference: 'QK12' },
    ]);
  });

  it('shows why the server refused, and retries the same sale with the same request id', async () => {
    const seen: CreateSaleMutationVariables[] = [];
    const message = 'Only 1 of RN1-BLACK-M available, so 2 cannot be taken.';
    const refused = vi.fn(() => ({ errors: [new GraphQLError(message, { extensions: { code: 'INSUFFICIENT_STOCK' } })] }));
    const stock = vi.fn(() => ({ data: { stock: [BLACK_M] } }));
    renderWithProviders(<SellPage />, [
      meMock('CASHIER'),
      shiftMock(openShift()),
      { ...stockMock, result: stock },
      lowStockMock,
      saleMock(seen, refused),
      saleMock(seen, refused),
    ]);
    const u = user();
    await addShirt(u, 2);
    await u.click(screen.getByRole('button', { name: /Complete sale/ }));
    expect(await screen.findByText(message)).toBeDefined();
    await u.click(screen.getByRole('button', { name: /Complete sale/ }));

    await waitFor(() => expect(refused).toHaveBeenCalledTimes(2));
    expect(seen[1]?.input.clientRequestId).toBe(seen[0]?.input.clientRequestId);
    // Each refusal reloads the stock: let both reloads land before the test ends.
    await waitFor(() => expect(stock).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add shirt' })).toBeDefined());
  });

  it('after a refused sale, shows how many are left now and caps the cart to it', async () => {
    const seen: CreateSaleMutationVariables[] = [];
    const message = 'Only 1 of RN1-BLACK-M available, so 2 cannot be taken.';
    // The first load shows 2; another till then sells one, which the reload after the refusal picks up.
    const stock = vi.fn().mockReturnValueOnce({ data: { stock: [BLACK_M] } }).mockReturnValue({ data: { stock: [{ ...BLACK_M, onHand: 1, available: 1 }] } });
    renderWithProviders(<SellPage />, [
      meMock('CASHIER'),
      shiftMock(openShift()),
      { ...stockMock, result: stock },
      lowStockMock,
      saleMock(seen, { errors: [new GraphQLError(message, { extensions: { code: 'INSUFFICIENT_STOCK' } })] }),
    ]);
    const u = user();
    await addShirt(u, 2);
    await u.click(screen.getByRole('button', { name: /Complete sale/ }));

    expect(await screen.findByText('Only 1 left now')).toBeDefined();
    expect(screen.getByRole('button', { name: 'One more RN1-BLACK-M' }).hasAttribute('disabled')).toBe(true);
    // One less brings the cart back to what is there, and the warning goes.
    await u.click(screen.getByRole('button', { name: 'One less RN1-BLACK-M' }));
    await waitFor(() => expect(screen.queryByText('Only 1 left now')).toBeNull());
  });

  it('offers only shirts on the shelf, shows the price, and adds the chosen size', async () => {
    const blackL = variant({ id: 'v-black-l', size: 'L', sku: 'RN1-BLACK-L', available: 3 });
    const whiteM = variant({ id: 'v-white-m', colour: 'White', sku: 'RN1-WHITE-M', available: 0, onHand: 0 });
    renderWithProviders(<SellPage />, [
      meMock('CASHIER'),
      shiftMock(openShift()),
      { ...stockMock, result: { data: { stock: [BLACK_M, blackL, whiteM] } } },
      lowStockMock,
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add shirt' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('button', { name: /^Add to sale/ })).toBeDefined();
    await choose(u, 'Shirt', /^Classic round neck/, dialog);
    // White has none left, so Black is the only colour and is picked already.
    expect(within(dialog).queryByRole('button', { name: 'White' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Black' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(dialog).getByTestId('add-shirt-price').textContent).toContain('TZS 15,000');
    await u.click(within(dialog).getByRole('button', { name: 'L, 3 left' }));
    await u.click(within(dialog).getByRole('button', { name: 'One more' }));
    await u.click(within(dialog).getByRole('button', { name: 'Add to sale · TZS 30,000' }));

    await waitFor(() => expect(screen.getByTestId('sale-total').textContent).toBe('TZS 30,000'));
    expect(screen.getAllByTestId('cart-line')).toHaveLength(1);
    await u.click(screen.getByRole('button', { name: 'Remove RN1-BLACK-L' }));
    expect(screen.getByTestId('sale-total').textContent).toBe('TZS 0');
  });
});
