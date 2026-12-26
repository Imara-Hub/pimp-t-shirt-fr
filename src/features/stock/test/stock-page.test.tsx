import type { MockLink } from '@apollo/client/testing';
import { GraphQLError } from 'graphql';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProductsDocument } from '@/features/catalogue/documents';
import type { Role } from '@/gql/graphql';
import { meMock } from '@/test/mocks';
import { choose } from '@/test/choose';
import { renderWithProviders } from '@/test/render';
import { AdjustStockDocument, LowStockDocument, ReceiveDeliveryDocument, StockDocument } from '../documents';
import { StockPage } from '../stock-page';
import { variant } from './fixtures';

const BLACK_M = variant();
const BLACK_L = variant({ id: 'v-black-l', size: 'L', sku: 'RN1-BLACK-L', onHand: 5, reserved: 3, available: 2, low: true });
const WHITE_S = variant({ id: 'v-white-s', colour: 'White', size: 'S', sku: 'RN1-WHITE-S', onHand: 0, available: 0, low: true });

const many = Number.POSITIVE_INFINITY;

const SHIRT = {
  __typename: 'Product' as const,
  id: 'p-1',
  name: 'Classic round neck',
  type: 'ROUND_NECK' as const,
  category: { __typename: 'Category' as const, id: 'c-1', name: 'Plain', active: true },
  colours: [{ __typename: 'ProductColour' as const, name: 'Black', key: 'BLACK', hex: '#111111' as string | null }],
  code: 'RN1',
  price: 15_000,
  cost: 8_000,
  lowStockLevel: 10,
  active: true,
};

function productsMock(products: (typeof SHIRT)[]): MockLink.MockedResponse {
  return { request: { query: ProductsDocument }, result: { data: { products } }, maxUsageCount: many };
}

function stockMock(productId: string | null = null, stock = [BLACK_M, BLACK_L, WHITE_S]): MockLink.MockedResponse {
  return { request: { query: StockDocument, variables: { productId, search: null } }, result: { data: { stock } }, maxUsageCount: many };
}

const lowStockMock: MockLink.MockedResponse = {
  request: { query: LowStockDocument },
  result: { data: { lowStock: [WHITE_S, BLACK_L] } },
  maxUsageCount: many,
};

function renderPage(role: Role, mocks: MockLink.MockedResponse[] = []) {
  renderWithProviders(<StockPage />, [meMock(role), stockMock(), lowStockMock, ...mocks]);
}

const user = () => userEvent.setup();

describe('StockPage', () => {
  it('sums up the whole shelf above the list', async () => {
    renderPage('CASHIER');
    expect((await screen.findByTestId('stat-On the shelf')).textContent).toBe('15');
    expect(screen.getByTestId('stat-Held for orders').textContent).toBe('3');
    expect(screen.getByTestId('stat-Running low').textContent).toBe('1');
    expect(screen.getByTestId('stat-Sold out').textContent).toBe('1');
  });

  it('shows each colour by size, with held shirts and low or out sizes marked', async () => {
    renderPage('MANAGER');
    const grid = await screen.findByTestId('stock-product');
    expect(within(grid).getByText('Classic round neck')).toBeDefined();
    expect(within(grid).getByRole('button', { name: 'Correct RN1-BLACK-M: 10 available' })).toBeDefined();
    expect(within(grid).getByRole('button', { name: 'Correct RN1-BLACK-L: 2 available, low' })).toBeDefined();
    expect(within(grid).getByRole('button', { name: 'Correct RN1-WHITE-S: 0 available, out' })).toBeDefined();
    expect(within(grid).getByText('+3 held')).toBeDefined();
  });

  it('hides sizes that are fine when "Low and out only" is on', async () => {
    renderPage('MANAGER');
    await screen.findByTestId('stock-product');
    await user().click(screen.getByText('Low and out only'));
    await waitFor(() => expect(screen.queryByRole('button', { name: /RN1-BLACK-M/ })).toBeNull());
    expect(screen.getByRole('button', { name: /RN1-WHITE-S/ })).toBeDefined();
  });

  it('lets a cashier look but not change anything', async () => {
    renderPage('CASHIER');
    const grid = await screen.findByTestId('stock-product');
    expect(within(grid).getByTitle('RN1-BLACK-M: 10 available')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Receive stock' })).toBeNull();
    expect(within(grid).queryByRole('button')).toBeNull();
  });

  it('shows the server refusing a count that would take held shirts', async () => {
    renderPage('MANAGER', [
      {
        request: {
          query: AdjustStockDocument,
          variables: { input: { variantId: 'v-black-l', reason: 'ADJUST', quantity: -4, note: 'Counted after closing', expectedOnHand: 5 } },
        },
        result: {
          errors: [
            new GraphQLError('Only 2 of RN1-BLACK-L available, so 4 cannot be taken.', {
              extensions: { code: 'INSUFFICIENT_STOCK' },
            }),
          ],
        },
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: /Correct RN1-BLACK-L/ }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Classic round neck · Black · L')).toBeDefined();
    await u.type(within(dialog).getByLabelText('Counted on the shelf'), '1');
    expect(within(dialog).getByText('Change: −4')).toBeDefined();
    await u.type(within(dialog).getByLabelText('Why'), 'Counted after closing');
    await u.click(within(dialog).getByRole('button', { name: 'Save count' }));

    expect(await within(dialog).findByText('Only 2 of RN1-BLACK-L available, so 4 cannot be taken.')).toBeDefined();
  });

  it('starts with a row per colour of the product and sends only the sizes that arrived', async () => {
    const received = vi.fn(() => ({ data: { receiveDelivery: [{ ...BLACK_M, onHand: 30, available: 30 }] } }));
    renderPage('OWNER', [
      productsMock([SHIRT]),
      stockMock('p-1'),
      {
        request: {
          query: ReceiveDeliveryDocument,
          variables: {
            input: { productId: 'p-1', colours: [{ colour: 'Black', hex: null, quantities: [{ size: 'M', quantity: 20 }] }], note: null },
          },
        },
        result: received,
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Receive stock' }));
    const dialog = await screen.findByRole('dialog');
    // The product's colour is there already: just type the counts.
    const black = await within(dialog).findByRole('group', { name: 'Black' });
    await u.type(within(black).getByLabelText('M'), '20');
    expect(within(dialog).queryByText(/new colour/i)).toBeNull();
    await u.click(within(dialog).getByRole('button', { name: 'Add 20 to stock' }));

    await waitFor(() => expect(received).toHaveBeenCalled());
  });

  it('receives several colours and sizes at once, adding a new colour with its swatch', async () => {
    const received = vi.fn(() => ({ data: { receiveDelivery: [{ ...BLACK_M, onHand: 12, available: 12 }] } }));
    renderPage('OWNER', [
      productsMock([SHIRT]),
      stockMock('p-1'),
      {
        request: {
          query: ReceiveDeliveryDocument,
          variables: {
            input: {
              productId: 'p-1',
              colours: [
                { colour: 'Black', hex: null, quantities: [{ size: 'M', quantity: 2 }, { size: 'XL', quantity: 4 }] },
                { colour: 'Red', hex: '#C62828', quantities: [{ size: 'S', quantity: 1 }, { size: 'M', quantity: 3 }] },
              ],
              note: 'Invoice 9',
            },
          },
        },
        result: received,
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Receive stock' }));
    const dialog = await screen.findByRole('dialog');
    const black = await within(dialog).findByRole('group', { name: 'Black' });
    await u.type(within(black).getByLabelText('M'), '2');
    await u.type(within(black).getByLabelText('XL'), '4');
    // Another colour in the same delivery: a listed one the product does not have yet.
    await u.click(within(dialog).getByRole('button', { name: 'Add colour' }));
    await choose(u, 'Colour 2', /^Red/, dialog);
    const red = within(dialog).getByRole('group', { name: 'Red' });
    expect(within(red).getByText('A new colour for this product: it is added to it.')).toBeDefined();
    await u.type(within(red).getByLabelText('S'), '1');
    await u.type(within(red).getByLabelText('M'), '3');
    await u.type(within(dialog).getByLabelText('Note (optional)'), 'Invoice 9');
    await u.click(within(dialog).getByRole('button', { name: 'Add 10 to stock' }));

    await waitFor(() => expect(received).toHaveBeenCalled());
  });

  it('asks for at least one size, and for the colour of a row with counts', async () => {
    renderPage('OWNER', [productsMock([SHIRT]), stockMock('p-1')]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Receive stock' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByRole('group', { name: 'Black' });
    await u.click(within(dialog).getByRole('button', { name: 'Add to stock' }));
    expect(await within(dialog).findByText('Enter how many arrived for at least one size')).toBeDefined();

    await u.click(within(dialog).getByRole('button', { name: 'Add colour' }));
    const second = within(dialog).getByRole('group', { name: 'Colour 2' });
    await u.type(within(second).getByLabelText('L'), '5');
    await u.click(within(dialog).getByRole('button', { name: 'Add 5 to stock' }));
    expect(await within(second).findByText('Enter the colour')).toBeDefined();
  });

  it('Enter goes to the next size, then the next colour, then the note; it does not send the delivery', async () => {
    renderPage('OWNER', [productsMock([SHIRT]), stockMock('p-1')]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Receive stock' }));
    const dialog = await screen.findByRole('dialog');
    const black = await within(dialog).findByRole('group', { name: 'Black' });
    await u.click(within(dialog).getByRole('button', { name: 'Add colour' }));
    const second = within(dialog).getByRole('group', { name: 'Colour 2' });

    await u.click(within(black).getByLabelText('S'));
    await u.keyboard('12{Enter}');
    expect(document.activeElement).toBe(within(black).getByLabelText('M'));
    await u.keyboard('3{Enter}');
    expect(document.activeElement).toBe(within(black).getByLabelText('L'));
    // From the last size of a colour to the first size of the next one.
    await u.click(within(black).getByLabelText('XXXL'));
    await u.keyboard('{Enter}');
    expect(document.activeElement).toBe(within(second).getByLabelText('S'));
    // After the last box: the note.
    await u.click(within(second).getByLabelText('XXXL'));
    await u.keyboard('{Enter}');
    expect(document.activeElement).toBe(within(dialog).getByLabelText('Note (optional)'));

    expect((within(black).getByLabelText('S') as HTMLInputElement).value).toBe('12');
    expect((within(black).getByLabelText('S') as HTMLInputElement).getAttribute('enterkeyhint')).toBe('next');
    // Nothing was sent: the dialog is still open, with no error.
    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(within(dialog).queryByRole('alert')).toBeNull();
  });

  it('removes a colour row', async () => {
    renderPage('OWNER', [productsMock([SHIRT]), stockMock('p-1')]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Receive stock' }));
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByRole('group', { name: 'Black' });
    await u.click(within(dialog).getByRole('button', { name: 'Add colour' }));
    expect(within(dialog).getAllByTestId('delivery-row')).toHaveLength(2);
    await u.click(within(dialog).getByRole('button', { name: 'Remove Colour 2' }));
    expect(within(dialog).getAllByTestId('delivery-row')).toHaveLength(1);
  });

  it('explains that stock needs a product when there is none', async () => {
    renderPage('OWNER', [productsMock([])]);
    await user().click(await screen.findByRole('button', { name: 'Receive stock' }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Add a product first: stock is received into a product.')).toBeDefined();
  });
});
