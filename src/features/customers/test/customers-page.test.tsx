import type { MockLink } from '@apollo/client/testing';
import { GraphQLError } from 'graphql';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { CustomersPage } from '../customers-page';
import { CreateCustomerDocument, CustomersDocument, UpdateCustomerDocument } from '../documents';

const JUMA = { __typename: 'Customer' as const, id: 'c-1', name: 'Juma Ally', phone: '+255754111222', note: 'Prefers WhatsApp' };
const NEEMA = { __typename: 'Customer' as const, id: 'c-2', name: 'Neema Mushi', phone: '+255712345678', note: null };

function listMock(search: string | null, items: (typeof JUMA | typeof NEEMA)[], nextCursor: string | null = null): MockLink.MockedResponse {
  return {
    request: { query: CustomersDocument, variables: { search, first: 50, after: null } },
    result: { data: { customers: { __typename: 'CustomerPage', items, nextCursor } } },
  };
}

const user = () => userEvent.setup();

describe('CustomersPage', () => {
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

  it('adds a customer and shows the list again from the top', async () => {
    const created = vi.fn(() => ({ data: { createCustomer: NEEMA } }));
    renderWithProviders(<CustomersPage />, [
      listMock(null, []),
      {
        request: { query: CreateCustomerDocument, variables: { input: { name: 'Neema Mushi', phone: '+255712345678', note: '' } } },
        result: created,
      },
      listMock(null, [NEEMA]),
    ]);
    expect(await screen.findByText('No customers yet')).toBeDefined();
    const u = user();
    await u.click(screen.getByRole('button', { name: 'Add customer' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Name'), 'Neema Mushi');
    await u.type(within(dialog).getByLabelText('Phone number'), '0712345678');
    await u.click(within(dialog).getByRole('button', { name: 'Add customer' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(created).toHaveBeenCalled();
    expect(await screen.findByText('Neema Mushi')).toBeDefined();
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
