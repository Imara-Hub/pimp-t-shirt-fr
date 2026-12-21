import type { MockLink } from '@apollo/client/testing';
import { GraphQLError } from 'graphql';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Toaster, toaster } from '@/components/toaster';
import { renderWithProviders } from '@/test/render';
import { CustomersPage } from '../customers-page';
import { CreateCustomerDocument, CustomerSummaryDocument, CustomersDocument, UpdateCustomerDocument } from '../documents';

const JUMA = { __typename: 'Customer' as const, id: 'c-1', name: 'Juma Ally', phone: '+255754111222', note: 'Prefers WhatsApp' };
const NEEMA = { __typename: 'Customer' as const, id: 'c-2', name: 'Neema Mushi', phone: '+255712345678', note: null };

function listMock(search: string | null, items: (typeof JUMA | typeof NEEMA)[]): MockLink.MockedResponse {
  return {
    request: { query: CustomersDocument, variables: { search, first: 25, offset: 0 } },
    result: { data: { customers: { __typename: 'CustomerPage', items, total: items.length } } },
  };
}

const user = () => userEvent.setup();

describe('CustomersPage', () => {
  it('sums up the customers above the list', async () => {
    renderWithProviders(<CustomersPage />, [
      listMock(null, [JUMA]),
      {
        request: { query: CustomerSummaryDocument },
        result: { data: { customerSummary: { __typename: 'CustomerSummary', total: 12, newThisMonth: 3, owingCount: 2, owingTotal: 38_000 } } },
      },
    ]);
    expect((await screen.findByTestId('stat-Customers')).textContent).toBe('12');
    await waitFor(() => expect(screen.getByTestId('stat-Owed to the shop').textContent).toBe('TZS 38,000'));
    expect(screen.getByTestId('stat-New this month').textContent).toBe('3');
    expect(screen.getByTestId('stat-Owing money').textContent).toBe('2');
  });

  it('lists customers with a tap-to-call number and their note', async () => {
    renderWithProviders(<CustomersPage />, [listMock(null, [NEEMA, JUMA])]);
    const rows = await screen.findAllByTestId('customer-row');
    expect(rows).toHaveLength(2);
    expect(within(rows[1]!).getByRole('link', { name: '+255 754 111 222' }).getAttribute('href')).toBe('tel:+255754111222');
    expect(within(rows[1]!).getByText('Prefers WhatsApp')).toBeDefined();
  });

  it('searches once typing stops', async () => {
    renderWithProviders(<CustomersPage />, [listMock(null, [NEEMA, JUMA]), listMock('0712', [NEEMA])]);
    await screen.findAllByTestId('customer-row');
    await user().type(screen.getByLabelText('Search customers'), '0712');
    await waitFor(() => expect(screen.getAllByTestId('customer-row')).toHaveLength(1));
    expect(screen.getByText('Neema Mushi')).toBeDefined();
  });

  it('says when nobody matches', async () => {
    renderWithProviders(<CustomersPage />, [listMock(null, [JUMA]), listMock('zz', [])]);
    await screen.findAllByTestId('customer-row');
    await user().type(screen.getByLabelText('Search customers'), 'zz');
    expect(await screen.findByText('Nobody matches')).toBeDefined();
  });

  it('adds a customer, says so, and shows the list again from the top', async () => {
    const created = vi.fn(() => ({ data: { createCustomer: NEEMA } }));
    renderWithProviders(
      <>
        <CustomersPage />
        <Toaster />
      </>,
      [
      listMock(null, []),
      {
        request: { query: CreateCustomerDocument, variables: { input: { name: 'Neema Mushi', phone: '+255712345678', note: '' } } },
        result: created,
      },
      listMock(null, [NEEMA]),
      ],
    );
    expect(await screen.findByText('No customers yet')).toBeDefined();
    const u = user();
    await u.click(screen.getByRole('button', { name: 'Add customer' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Neema Mushi');
    await u.type(within(dialog).getByLabelText('Phone number'), '0712345678');
    await u.click(within(dialog).getByRole('button', { name: 'Add customer' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(created).toHaveBeenCalled();
    expect((await screen.findByTestId('toast')).textContent).toContain('Neema Mushi added');
    expect(await screen.findByTestId('customer-row')).toBeDefined();
    toaster.remove();
  });

  it('shows who already has the number', async () => {
    const message = 'This number already belongs to Juma Ally.';
    renderWithProviders(<CustomersPage />, [
      listMock(null, [JUMA]),
      {
        request: { query: CreateCustomerDocument, variables: { input: { name: 'Juma A', phone: '+255754111222', note: '' } } },
        result: {
          errors: [new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT', issues: [{ path: 'phone', message }] } })],
        },
      },
    ]);
    await screen.findAllByTestId('customer-row');
    const u = user();
    await u.click(screen.getByRole('button', { name: 'Add customer' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Juma A');
    await u.type(within(dialog).getByLabelText('Phone number'), '754111222');
    await u.click(within(dialog).getByRole('button', { name: 'Add customer' }));

    expect(await within(dialog).findByText(message)).toBeDefined();
  });

  it('edits a customer, clearing the note', async () => {
    const updated = vi.fn(() => ({ data: { updateCustomer: { ...JUMA, note: null } } }));
    renderWithProviders(<CustomersPage />, [
      listMock(null, [JUMA]),
      {
        request: {
          query: UpdateCustomerDocument,
          variables: { id: 'c-1', input: { name: 'Juma Ally', phone: '+255754111222', note: '' } },
        },
        result: updated,
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Edit Juma Ally' }));
    const dialog = await screen.findByRole('dialog');
    await u.clear(within(dialog).getByLabelText('Note (optional)'));
    await u.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(updated).toHaveBeenCalled();
    expect(screen.queryByText('Prefers WhatsApp')).toBeNull();
  });
});
