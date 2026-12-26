import type { MockLink } from '@apollo/client/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { choose } from '@/test/choose';
import { renderWithProviders } from '@/test/render';
import {
  CategoriesDocument,
  CreateCategoryDocument,
  CreateProductDocument,
  ProductsDocument,
  UpdateProductDocument,
} from '../documents';
import { ProductsPage } from '../products-page';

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

const ACTIVE = { search: null, type: null, includeInactive: false };

const CATEGORIES = [
  { __typename: 'Category' as const, id: 'c-1', name: 'Plain', active: true },
  { __typename: 'Category' as const, id: 'c-2', name: 'Printed', active: true },
];

function categoriesMock(variables: Record<string, unknown> = {}): MockLink.MockedResponse {
  return { request: { query: CategoriesDocument, variables }, result: { data: { categories: CATEGORIES } }, maxUsageCount: 5 };
}

function productsMock(variables = ACTIVE, products: unknown[] = [SHIRT]): MockLink.MockedResponse {
  return { request: { query: ProductsDocument, variables }, result: { data: { products } }, maxUsageCount: 5 };
}

describe('ProductsPage', () => {
  it('lists products in a table: code, type, price, cost, profit and low-stock level', async () => {
    renderWithProviders(<ProductsPage />, [productsMock()]);
    const row = await screen.findByTestId('product-row');
    const cells = within(row).getAllByRole('cell').map((cell) => cell.textContent);
    expect(cells.slice(0, 9)).toEqual(['Classic round neck', 'RN1', 'Round neck', 'Plain', 'TZS 15,000', 'TZS 8,000', 'TZS 7,000', '10', 'Active']);
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Name', 'Code', 'Type', 'Category', 'Price', 'Cost', 'Profit', 'Low at', 'Status', '',
    ]);
    expect(within(row).getByLabelText('Black')).toBeDefined();
  });

  it('leaves cost and profit empty when the server hides the cost', async () => {
    renderWithProviders(<ProductsPage />, [productsMock(ACTIVE, [{ ...SHIRT, cost: null }])]);
    const row = await screen.findByTestId('product-row');
    const cells = within(row).getAllByRole('cell').map((cell) => cell.textContent);
    expect(cells.slice(4, 7)).toEqual(['TZS 15,000', '', '']);
  });

  it('adds a product, reading "15,000" as 15000', async () => {
    const created = vi.fn(() => ({ data: { createProduct: { ...SHIRT, id: 'p-2', name: 'Polo', type: 'POLO' as const, code: 'PL1' } } }));
    renderWithProviders(<ProductsPage />, [
      productsMock(),
      categoriesMock(),
      {
        request: {
          query: CreateProductDocument,
          variables: {
            input: {
              name: 'Polo',
              type: 'POLO',
              categoryId: 'c-2',
              colours: [{ name: 'White', hex: '#FFFFFF' }],
              price: 25_000,
              cost: 12_500,
              lowStockLevel: 5,
            },
          },
        },
        result: created,
      },
    ]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Add product' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Polo');
    await choose(u, 'Type', 'Polo', dialog);
    await choose(u, 'Category', 'Printed', dialog);
    // A listed colour brings its swatch: no colour to pick by hand.
    await choose(u, 'Name of colour 1', 'White', dialog);
    expect(within(dialog).queryByLabelText('Pick the colour of White')).toBeNull();
    const price = within(dialog).getByLabelText('Selling price');
    await u.type(price, '25000');
    expect((price as HTMLInputElement).value).toBe('25,000');
    await u.type(within(dialog).getByLabelText('Cost'), '12,500');
    await u.type(within(dialog).getByLabelText('Low-stock level'), '5');
    await u.click(within(dialog).getByRole('button', { name: 'Add product' }));

    await waitFor(() => expect(created).toHaveBeenCalled());
  });

  it('asks for the missing amounts before sending', async () => {
    renderWithProviders(<ProductsPage />, [productsMock(), categoriesMock()]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Add product' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Polo');
    await u.click(within(dialog).getByRole('button', { name: 'Add product' }));

    expect(await within(dialog).findByText('Enter the selling price')).toBeDefined();
    expect(within(dialog).getByText('Enter the cost')).toBeDefined();
    expect(within(dialog).getByText('Enter the low-stock level')).toBeDefined();
    expect(within(dialog).getByText('Enter the colour')).toBeDefined();
    expect(within(dialog).getAllByText('Choose a category')).toHaveLength(2);
  });

  it('takes a colour not on the list: typed, with its swatch picked by hand', async () => {
    const created = vi.fn(() => ({ data: { createProduct: { ...SHIRT, id: 'p-2' } } }));
    renderWithProviders(<ProductsPage />, [
      productsMock(),
      categoriesMock(),
      {
        request: {
          query: CreateProductDocument,
          variables: {
            input: {
              name: 'Sunset tee',
              type: 'ROUND_NECK',
              categoryId: 'c-1',
              colours: [{ name: 'Sunset', hex: '#FF7F00' }],
              price: 15_000,
              cost: 8_000,
              lowStockLevel: 2,
            },
          },
        },
        result: created,
      },
    ]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Add product' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Sunset tee');
    await choose(u, 'Category', 'Plain', dialog);
    await choose(u, 'Name of colour 1', 'Other colour…', dialog);
    await u.type(within(dialog).getByLabelText('Name of the colour'), 'Sunset');
    fireEvent.change(within(dialog).getByLabelText('Pick the colour of Sunset'), { target: { value: '#ff7f00' } });
    await u.type(within(dialog).getByLabelText('Selling price'), '15000');
    await u.type(within(dialog).getByLabelText('Cost'), '8000');
    await u.type(within(dialog).getByLabelText('Low-stock level'), '2');
    await u.click(within(dialog).getByRole('button', { name: 'Add product' }));

    await waitFor(() => expect(created).toHaveBeenCalled());
  });

  it('adds a category from the Categories window', async () => {
    const created = vi.fn(() => ({
      data: { createCategory: { __typename: 'Category' as const, id: 'c-3', name: 'Kids', active: true } },
    }));
    renderWithProviders(<ProductsPage />, [
      productsMock(),
      categoriesMock({ includeInactive: true }),
      { request: { query: CreateCategoryDocument, variables: { input: { name: 'Kids' } } }, result: created },
    ]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Categories' }));
    let dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Printed')).toBeDefined();
    await u.click(within(dialog).getByRole('button', { name: 'Add category' }));
    dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), '  Kids ');
    await u.click(within(dialog).getByRole('button', { name: 'Add category' }));

    await waitFor(() => expect(created).toHaveBeenCalled());
  });

  it('refuses the same colour twice', async () => {
    renderWithProviders(<ProductsPage />, [productsMock(), categoriesMock()]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Add product' }));
    const dialog = await screen.findByRole('dialog');
    await choose(u, 'Name of colour 1', 'Navy blue', dialog);
    await u.click(within(dialog).getByRole('button', { name: 'Add colour' }));
    await choose(u, 'Name of colour 2', 'Other colour…', dialog);
    await u.type(within(dialog).getByLabelText('Name of the colour'), 'navy-blue');
    await u.click(within(dialog).getByRole('button', { name: 'Add product' }));

    expect(await within(dialog).findByText('List each colour only once')).toBeDefined();
  });

  it('edits a product without changing its type', async () => {
    const updated = vi.fn(() => ({ data: { updateProduct: { ...SHIRT, price: 18_000 } } }));
    renderWithProviders(<ProductsPage />, [
      productsMock(),
      categoriesMock(),
      {
        request: {
          query: UpdateProductDocument,
          variables: {
            id: 'p-1',
            input: {
              name: SHIRT.name,
              categoryId: 'c-1',
              colours: [{ name: 'Black', hex: '#111111' }],
              price: 18_000,
              cost: 8_000,
              lowStockLevel: 10,
            },
          },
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
