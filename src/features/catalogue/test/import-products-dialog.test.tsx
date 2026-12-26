import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { CategoriesDocument, ImportProductsDocument, ProductsDocument } from '../documents';
import { ImportProductsDialog } from '../import-products-dialog';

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
const many = Number.POSITIVE_INFINITY;
const LOOKUPS: MockLink.MockedResponse[] = [
  {
    request: { query: CategoriesDocument, variables: { includeInactive: true } },
    result: { data: { categories: [{ __typename: 'Category', id: 'c-1', name: 'Plain', active: true }] } },
    maxUsageCount: many,
  },
  { request: { query: ProductsDocument, variables: { includeInactive: true } }, result: { data: { products: [SHIRT] } }, maxUsageCount: many },
];
const CSV = [
  'Name,Type,Category,Colours,Price,Cost,Low stock level',
  'Club polo,Polo,Plain,"White, Red","25,000",14000,',
  'Classic round neck,Round neck,Plain,Black,15000,8000,10',
].join('\n');
const CLUB_POLO = {
  name: 'Club polo',
  type: 'POLO',
  categoryId: 'c-1',
  colours: [
    { name: 'White', hex: '#FFFFFF' },
    { name: 'Red', hex: '#C62828' },
  ],
  price: 25000,
  cost: 14000,
  lowStockLevel: 5,
};

async function pick(csv: string) {
  const u = userEvent.setup();
  const dialog = await screen.findByRole('dialog');
  await u.upload(within(dialog).getByTestId('spreadsheet-input'), new File([csv], 'products.csv', { type: 'text/csv' }));
  return { u, dialog };
}

describe('ImportProductsDialog', () => {
  it('previews the list, skips names already in the POS, and adds the rest at once', async () => {
    const saved = vi.fn(() => ({ data: { importProducts: { __typename: 'ProductImport', created: [{ ...SHIRT, id: 'p-2', name: 'Club polo' }], skipped: [] } } }));
    const onClose = vi.fn();
    renderWithProviders(<ImportProductsDialog onClose={onClose} />, [
      ...LOOKUPS,
      { request: { query: ImportProductsDocument, variables: { input: { products: [CLUB_POLO] } } }, result: saved },
    ]);
    const { u, dialog } = await pick(CSV);

    const rows = await within(dialog).findAllByTestId('import-row');
    expect(rows).toHaveLength(2);
    expect(within(rows[0] as HTMLElement).getByText('Ready')).toBeDefined();
    expect(within(rows[1] as HTMLElement).getByText('Already in the POS: skipped')).toBeDefined();
    await u.click(within(dialog).getByRole('button', { name: 'Add products (1)' }));

    await waitFor(() => expect(saved).toHaveBeenCalled());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('shows what to fix on each row and saves nothing until the file is fixed', async () => {
    renderWithProviders(<ImportProductsDialog onClose={() => {}} />, LOOKUPS);
    const { u, dialog } = await pick('Name,Type,Category,Colours,Price,Cost\nTee,Tank top,Plain,Black,15000,8000');

    expect(await within(dialog).findByText('Unknown type "Tank top": use Round neck, Polo, V-neck or Oversized')).toBeDefined();
    await u.click(within(dialog).getByRole('button', { name: 'Add products (0)' }));
    expect(await within(dialog).findByText(/Rows to fix first: 1/)).toBeDefined();
  });

  it('names the missing columns', async () => {
    renderWithProviders(<ImportProductsDialog onClose={() => {}} />, LOOKUPS);
    const { dialog } = await pick('Name,Price\nTee,1');
    expect(await within(dialog).findByText(/missing these columns: Type, Category, Colours, Cost/)).toBeDefined();
  });

  it('puts a row the server refuses on that row', async () => {
    renderWithProviders(<ImportProductsDialog onClose={() => {}} />, [
      ...LOOKUPS,
      {
        request: { query: ImportProductsDocument, variables: { input: { products: [CLUB_POLO] } } },
        result: {
          errors: [
            new GraphQLError('Invalid input.', {
              extensions: { code: 'BAD_USER_INPUT', issues: [{ path: 'products.0.categoryId', message: 'Plain is switched off' }] },
            }),
          ],
        },
      },
    ]);
    const { u, dialog } = await pick(CSV);
    await within(dialog).findAllByTestId('import-row');
    await u.click(within(dialog).getByRole('button', { name: 'Add products (1)' }));

    const first = (await within(dialog).findAllByTestId('import-row'))[0] as HTMLElement;
    expect(await within(first).findByText('Plain is switched off')).toBeDefined();
  });
});
