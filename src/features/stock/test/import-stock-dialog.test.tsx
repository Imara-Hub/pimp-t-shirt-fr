import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProductsDocument } from '@/features/catalogue/documents';
import { renderWithProviders } from '@/test/render';
import { ReceiveDeliveriesDocument } from '../documents';
import { ImportStockDialog } from '../import-stock-dialog';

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
const PRODUCTS: MockLink.MockedResponse = {
  request: { query: ProductsDocument },
  result: { data: { products: [SHIRT] } },
  maxUsageCount: Number.POSITIVE_INFINITY,
};

describe('ImportStockDialog', () => {
  it('previews a stock list and adds it all at once, with the note', async () => {
    const saved = vi.fn(() => ({ data: { receiveDeliveries: [] } }));
    const onClose = vi.fn();
    renderWithProviders(<ImportStockDialog onClose={onClose} />, [
      PRODUCTS,
      {
        request: {
          query: ReceiveDeliveriesDocument,
          variables: {
            input: {
              deliveries: [
                {
                  productId: 'p-1',
                  colours: [
                    { colour: 'Black', hex: null, quantities: [{ size: 'M', quantity: 10 }] },
                    { colour: 'Red', hex: '#C62828', quantities: [{ size: 'S', quantity: 2 }] },
                  ],
                },
              ],
              note: 'March list',
            },
          },
        },
        result: saved,
      },
    ]);
    const u = userEvent.setup();
    const dialog = await screen.findByRole('dialog');
    const csv = 'Product,Colour,S,M,L\nRN1,Black,,10,\nRN1,Red,2,,\nRN1,White,,,';
    await u.upload(within(dialog).getByTestId('spreadsheet-input'), new File([csv], 'stock.csv', { type: 'text/csv' }));

    const rows = await within(dialog).findAllByTestId('import-row');
    expect(rows).toHaveLength(2);
    expect(within(rows[1] as HTMLElement).getByText('new colour')).toBeDefined();
    await u.type(within(dialog).getByLabelText('Note (optional)'), 'March list');
    await u.click(within(dialog).getByRole('button', { name: 'Add 12 to stock' }));

    await waitFor(() => expect(saved).toHaveBeenCalled());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('marks an unknown product and saves nothing', async () => {
    renderWithProviders(<ImportStockDialog onClose={() => {}} />, [PRODUCTS]);
    const u = userEvent.setup();
    const dialog = await screen.findByRole('dialog');
    await u.upload(within(dialog).getByTestId('spreadsheet-input'), new File(['Product,Colour,S\nXX1,Black,1'], 'stock.csv'));

    expect(await within(dialog).findByText('No active product "XX1"')).toBeDefined();
    await u.click(within(dialog).getByRole('button', { name: 'Add 1 to stock' }));
    expect(await within(dialog).findByText(/Rows to fix first: 1/)).toBeDefined();
  });
});
