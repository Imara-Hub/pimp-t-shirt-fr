import type { MockLink } from '@apollo/client/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { CustomersDocument } from '@/features/customers/documents';
import { StockDocument } from '@/features/stock/documents';
import { variant } from '@/features/stock/test/fixtures';
import type { CreatePrintOrderMutationVariables, QuotePrintOrderQueryVariables } from '@/gql/graphql';
import { meMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';
import { CreatePrintOrderDocument, QuotePrintOrderDocument } from '../documents';
import { NewPrintOrderPage } from '../new-print-order-page';
import { printOrder } from './fixtures';

const many = Number.POSITIVE_INFINITY;
const JUMA = { __typename: 'Customer' as const, id: 'c-1', name: 'Juma Ally', phone: '+255754111222', note: null };
const QUOTE_LINE = { __typename: 'PrintOrderLine' as const, size: null };

function mocks(created: CreatePrintOrderMutationVariables[]): MockLink.MockedResponse[] {
  return [
    meMock('CASHIER'),
    {
      request: { query: StockDocument, variables: { productId: null, search: null } },
      result: { data: { stock: [variant(), variant({ id: 'v-black-l', size: 'L', sku: 'RN1-BLACK-L', available: 5 })] } },
      maxUsageCount: many,
    },
    {
      request: { query: CustomersDocument, variables: { search: 'Juma', first: 5, after: null } },
      result: { data: { customers: { __typename: 'CustomerPage', items: [JUMA], nextCursor: null } } },
      maxUsageCount: many,
    },
    {
      request: { query: QuotePrintOrderDocument, variables: (_: QuotePrintOrderQueryVariables) => true },
      result: {
        data: {
          quotePrintOrder: {
            __typename: 'PrintOrderQuote',
            total: 65_000,
            depositDue: 32_500,
            lines: [
              { ...QUOTE_LINE, kind: 'SHIRT', size: 'M', quantity: 2, unitPrice: 15_000, lineTotal: 30_000 },
              { ...QUOTE_LINE, kind: 'DTF_SHEETS', quantity: 2, unitPrice: 15_000, lineTotal: 30_000 },
              { ...QUOTE_LINE, kind: 'DESIGN_FEE', quantity: 1, unitPrice: 5_000, lineTotal: 5_000 },
            ],
          },
        },
      },
      maxUsageCount: many,
    },
    {
      request: {
        query: CreatePrintOrderDocument,
        variables: (variables: CreatePrintOrderMutationVariables) => {
          created.push(variables);
          return true;
        },
      },
      result: { data: { createPrintOrder: printOrder({ paid: 32_500, balance: 32_500 }) } },
    },
  ];
}

it('takes a print order: customer, shirts, print, due date, the deposit, then the receipt', async () => {
  const created: CreatePrintOrderMutationVariables[] = [];
  renderWithProviders(<NewPrintOrderPage />, mocks(created));
  const u = userEvent.setup();

  await u.type(screen.getByLabelText('Find customer'), 'Juma');
  await u.click(await screen.findByRole('button', { name: /Juma Ally/ }));
  await u.selectOptions(await screen.findByLabelText('Shirt'), 'p-1');
  await u.selectOptions(screen.getByLabelText('Colour'), 'Black');
  await u.type(screen.getByLabelText('M'), '2');
  await u.click(within(screen.getByRole('radiogroup', { name: 'Front print size' })).getByRole('radio', { name: 'A4' }));
  await u.clear(screen.getByLabelText('DTF sheets'));
  await u.type(screen.getByLabelText('DTF sheets'), '2');
  fireEvent.change(screen.getByLabelText('Due on'), { target: { value: '2027-01-10' } });

  expect((await screen.findByTestId('print-order-total')).textContent).toBe('TZS 65,000');
  expect(screen.getByText('2 DTF sheets (57 × 100 cm)')).toBeDefined();
  expect(screen.getByTestId('deposit-due').textContent).toBe('TZS 32,500');
  expect(screen.getByRole('button', { name: /Take order/ })).toHaveProperty('disabled', true);
  await u.click(screen.getByRole('button', { name: 'Deposit' }));
  await u.click(screen.getByRole('button', { name: /Take order/ }));

  const receipt = await screen.findByRole('dialog');
  expect(within(receipt).getByText('Order P-000001 taken')).toBeDefined();
  await waitFor(() => expect(created).toHaveLength(1));
  expect(created[0]?.input).toMatchObject({
    customerId: 'c-1',
    productId: 'p-1',
    colour: 'Black',
    sizes: [{ size: 'M', quantity: 2 }],
    placements: [{ position: 'FRONT', printSize: 'A4' }],
    sheets: 2,
    dueDate: '2027-01-10T20:59:00.000Z',
    rush: false,
    depositPercent: 50,
    designUrl: null,
    payments: [{ method: 'CASH', amount: 32_500, reference: null }],
  });
});

it('says what is missing before sending', async () => {
  renderWithProviders(<NewPrintOrderPage />, mocks([]));
  const u = userEvent.setup();
  await screen.findByLabelText('Shirt');
  await u.click(screen.getByRole('button', { name: /Take order/ }));
  expect(await screen.findByText('Pick or add the customer')).toBeDefined();
  expect(screen.getByText('Enter how many of at least one size')).toBeDefined();
  expect(screen.getByText('Pick where the design goes')).toBeDefined();
  expect(screen.getByText('Pick the day it is due')).toBeDefined();
});
