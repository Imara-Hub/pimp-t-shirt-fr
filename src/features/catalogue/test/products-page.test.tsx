import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { CreateProductDocument, ProductsDocument, UpdateProductDocument } from '../documents';
import { ProductsPage } from '../products-page';

const SHIRT = {
  __typename: 'Product' as const,
  id: 'p-1',
  name: 'Classic round neck',
  type: 'ROUND_NECK' as const,
  code: 'RN1',
  price: 15_000,
  cost: 8_000,
  lowStockLevel: 10,
  active: true,
};

const ACTIVE = { search: null, type: null, includeInactive: false };

function productsMock(variables = ACTIVE, products: unknown[] = [SHIRT]): MockLink.MockedResponse {
  return { request: { query: ProductsDocument, variables }, result: { data: { products } }, maxUsageCount: 5 };
}

describe('ProductsPage', () => {
  it('lists products with code, type, price and cost', async () => {
    renderWithProviders(<ProductsPage />, [productsMock()]);
    const row = await screen.findByTestId('product-row');
    expect(within(row).getByText('RN1')).toBeDefined();
    expect(within(row).getByText('TZS 15,000')).toBeDefined();
    expect(within(row).getByText('Cost TZS 8,000')).toBeDefined();
    expect(within(row).getByText(/Round neck · Low stock at 10/)).toBeDefined();
  });

  it('hides the cost line when the server hides the cost', async () => {
    renderWithProviders(<ProductsPage />, [productsMock(ACTIVE, [{ ...SHIRT, cost: null }])]);
    const row = await screen.findByTestId('product-row');
    expect(within(row).queryByText(/^Cost/)).toBeNull();
  });

  it('adds a product, reading "15,000" as 15000', async () => {
    const created = vi.fn(() => ({ data: { createProduct: { ...SHIRT, id: 'p-2', name: 'Polo', type: 'POLO' as const, code: 'PL1' } } }));
    renderWithProviders(<ProductsPage />, [
      productsMock(),
      {
        request: {
          query: CreateProductDocument,
          variables: { input: { name: 'Polo', type: 'POLO', price: 25_000, cost: 12_500, lowStockLevel: 5 } },
        },
        result: created,
      },
    ]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Add product' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Polo');
    await u.selectOptions(within(dialog).getByLabelText('Type'), 'POLO');
    const price = within(dialog).getByLabelText('Selling price');
    await u.type(price, '25000');
    expect((price as HTMLInputElement).value).toBe('25,000');
    await u.type(within(dialog).getByLabelText('Cost'), '12,500');
    await u.type(within(dialog).getByLabelText('Low-stock level'), '5');
    await u.click(within(dialog).getByRole('button', { name: 'Add product' }));

    await waitFor(() => expect(created).toHaveBeenCalled());
  });

  it('asks for the missing amounts before sending', async () => {
    renderWithProviders(<ProductsPage />, [productsMock()]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Add product' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Polo');
    await u.click(within(dialog).getByRole('button', { name: 'Add product' }));

    expect(await within(dialog).findByText('Enter the selling price')).toBeDefined();
    expect(within(dialog).getByText('Enter the cost')).toBeDefined();
    expect(within(dialog).getByText('Enter the low-stock level')).toBeDefined();
  });

  it('edits a product without changing its type', async () => {
    const updated = vi.fn(() => ({ data: { updateProduct: { ...SHIRT, price: 18_000 } } }));
    renderWithProviders(<ProductsPage />, [
      productsMock(),
      {
        request: {
          query: UpdateProductDocument,
          variables: { id: 'p-1', input: { name: SHIRT.name, price: 18_000, cost: 8_000, lowStockLevel: 10 } },
        },
        result: updated,
      },
    ]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Edit Classic round neck' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText('Type')).toBeNull();
    const price = within(dialog).getByLabelText('Selling price');
    await u.clear(price);
    await u.type(price, '18000');
    await u.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(updated).toHaveBeenCalled());
  });
});
