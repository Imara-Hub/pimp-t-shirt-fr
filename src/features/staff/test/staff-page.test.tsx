import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { InviteFieldsFragment, StaffFieldsFragment } from '@/gql/graphql';
import { meMock } from '@/test/mocks';
import { choose } from '@/test/choose';
import { renderWithProviders } from '@/test/render';
import { SalesDocument } from '@/features/sales/documents';
import { sale } from '@/features/sales/test/fixtures';
import {
  CancelInviteDocument,
  CreateStaffDocument,
  DeactivateStaffDocument,
  InvitesDocument,
  InviteStaffDocument,
  PinResetLinkDocument,
  StaffDocument,
  UpdateStaffDocument,
} from '../documents';
import { StaffPage } from '../staff-page';

const monthSales = (count: number, total: number) => ({ __typename: 'StaffSales' as const, count, total });
const OWNER = {
  __typename: 'User' as const,
  id: 'me-1',
  name: 'Neema Mushi',
  phone: '+255754000000',
  role: 'OWNER' as StaffFieldsFragment['role'],
  active: true,
  salesThisMonth: monthSales(0, 0),
};
const CASHIER = { ...OWNER, id: 'u-2', name: 'Asha Juma', phone: '+255712345678', role: 'CASHIER' as const, salesThisMonth: monthSales(1, 18_000) };
const PRINTER = { ...OWNER, id: 'u-4', name: 'Musa Hamisi', phone: '+255765432100', role: 'PRINT_OPERATOR' as const };

function staffMock(users: StaffFieldsFragment[] = [OWNER, CASHIER]): MockLink.MockedResponse {
  return { request: { query: StaffDocument }, result: { data: { users } } };
}

function invite(overrides: Partial<InviteFieldsFragment> = {}): InviteFieldsFragment & { __typename: 'Invite' } {
  return { __typename: 'Invite', id: 'i-1', kind: 'JOIN', name: 'Rehema', role: 'CASHIER', expiresAt: '2026-12-21T09:00:00.000Z', ...overrides };
}

function invitesMock(invites: InviteFieldsFragment[] = []): MockLink.MockedResponse {
  return { request: { query: InvitesDocument }, result: { data: { invites } } };
}

function renderPage(mocks: MockLink.MockedResponse[] = []) {
  renderWithProviders(<StaffPage />, [meMock('OWNER'), staffMock(), staffMock(), invitesMock(), ...mocks]);
}

const user = () => userEvent.setup();

describe('StaffPage', () => {
  it('shows what each seller took this month and opens their sales', async () => {
    renderWithProviders(<StaffPage />, [
      meMock('OWNER'),
      staffMock([OWNER, CASHIER, PRINTER]),
      invitesMock(),
      {
        request: { query: SalesDocument, variables: { filter: { cashierId: 'u-2' }, first: 25, offset: 0 } },
        result: { data: { sales: { __typename: 'SalePage', items: [sale()], total: 1 } } },
      },
    ]);
    const rows = await screen.findAllByTestId('staff-row');
    expect(within(rows[1]!).getByTestId('staff-month-sales').textContent).toBe('1 sale this month · TZS 18,000');
    expect(within(rows[2]!).getByTestId('staff-month-sales').textContent).toBe('');
    expect(within(rows[2]!).queryByRole('button', { name: /Sales by/ })).toBeNull();

    await user().click(within(rows[1]!).getByRole('button', { name: 'Sales by Asha Juma' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sales by Asha Juma' });
    expect(await within(dialog).findByTestId('sale-row')).toBeDefined();
  });

  it('counts the team above the list: everyone, the active ones, and the active cashiers and print operators', async () => {
    renderWithProviders(<StaffPage />, [meMock('OWNER'), staffMock([OWNER, CASHIER, { ...PRINTER, active: false }]), invitesMock()]);
    expect((await screen.findByTestId('stat-Team')).textContent).toBe('3');
    expect(screen.getByTestId('stat-Active').textContent).toBe('2');
    expect(screen.getByTestId('stat-Cashiers').textContent).toBe('1');
    expect(screen.getByTestId('stat-Print operators').textContent).toBe('0');
  });

  it('lists staff with their role, and lets nobody deactivate themselves', async () => {
    renderPage();
    const rows = await screen.findAllByTestId('staff-row');
    expect(rows).toHaveLength(2);
    expect(within(rows[1]!).getByText('+255 712 345 678')).toBeDefined();
    expect(within(rows[1]!).getByText('Cashier')).toBeDefined();
    expect(await within(rows[0]!).findByText('You')).toBeDefined();
    expect(within(rows[0]!).queryByRole('button', { name: /Deactivate/ })).toBeNull();
    expect(within(rows[1]!).getByRole('button', { name: 'Deactivate Asha Juma' })).toBeDefined();
  });

  it('adds staff by name and role, and shows the one-time link to send them', async () => {
    const invited = vi.fn(() => ({
      data: { inviteStaff: { __typename: 'InviteLink' as const, token: 'tok-1', invite: invite({ name: 'Baraka', role: 'MANAGER' }) } },
    }));
    renderPage([
      { request: { query: InviteStaffDocument, variables: { input: { name: 'Baraka', role: 'MANAGER' } } }, result: invited },
      invitesMock([invite({ name: 'Baraka', role: 'MANAGER' })]),
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add staff' }));
    const dialog = await screen.findByRole('dialog');
    await u.click(within(dialog).getByRole('radio', { name: 'Send a link' }));
    // By link, the Owner types neither a phone number nor a PIN.
    expect(within(dialog).queryByLabelText('Phone number')).toBeNull();
    expect(within(dialog).queryAllByLabelText(/PIN digit/)).toHaveLength(0);
    await u.type(within(dialog).getByPlaceholderText('Full name'), 'Baraka');
    await choose(u, 'Role', 'Manager', dialog);
    await u.click(within(dialog).getByRole('button', { name: 'Make link' }));

    const linkDialog = await screen.findByRole('dialog', { name: 'Send this link to Baraka' });
    expect(within(linkDialog).getByTestId('invite-link').textContent).toBe(`${window.location.origin}/join/tok-1`);
    const whatsapp = within(linkDialog).getByRole('link', { name: 'Send on WhatsApp' });
    expect(decodeURIComponent(whatsapp.getAttribute('href') ?? '')).toBe(
      `https://wa.me/?text=Hello Baraka, open this link to join Pimp My T-shirt: ${window.location.origin}/join/tok-1`,
    );
    expect(invited).toHaveBeenCalled();
    expect(await screen.findByTestId('invite-row')).toBeDefined();
  });

  it('checks the name before making a link', async () => {
    renderPage();
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add staff' }));
    const dialog = await screen.findByRole('dialog');
    await u.click(within(dialog).getByRole('radio', { name: 'Send a link' }));
    await u.click(within(dialog).getByRole('button', { name: 'Make link' }));

    expect(await within(dialog).findByText('Enter a name')).toBeDefined();
  });

  it('makes a PIN-reset link for a staff member', async () => {
    const made = vi.fn(() => ({
      data: { pinResetLink: { __typename: 'InviteLink' as const, token: 'tok-2', invite: invite({ kind: 'PIN_RESET', name: 'Asha Juma' }) } },
    }));
    renderPage([{ request: { query: PinResetLinkDocument, variables: { userId: 'u-2' } }, result: made }, invitesMock()]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'New PIN for Asha Juma' }));
    const dialog = await screen.findByRole('dialog');
    await u.click(within(dialog).getByRole('radio', { name: 'Send a link' }));
    expect(within(dialog).getByText(/logs them out of every other device/)).toBeDefined();
    await u.click(within(dialog).getByRole('button', { name: 'Make link' }));

    const linkDialog = await screen.findByRole('dialog', { name: 'Send this link to Asha Juma' });
    expect(within(linkDialog).getByTestId('invite-link').textContent).toMatch(/\/join\/tok-2$/);
    expect(made).toHaveBeenCalled();
  });

  it('adds staff with the phone in +255 form and the chosen role and PIN', async () => {
    const created = vi.fn(() => ({
      data: { createUser: { ...CASHIER, id: 'u-3', name: 'Baraka', phone: '+255687654321', role: 'MANAGER' as const } },
    }));
    renderPage([
      {
        request: {
          query: CreateStaffDocument,
          variables: { input: { name: 'Baraka', phone: '+255687654321', role: 'MANAGER', pin: '246802' } },
        },
        result: created,
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add staff' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByPlaceholderText('Full name'), 'Baraka');
    await u.type(within(dialog).getByLabelText('Phone number (optional; Owners need one)'), '0687 654 321');
    expect(within(dialog).getByRole('radio', { name: '4 digits' })).toBeDefined();
    await choose(u, 'Role', 'Manager', dialog);
    // A Manager's PIN has 6 digits: no 4-digit choice.
    expect(within(dialog).queryByRole('radio', { name: '4 digits' })).toBeNull();
    expect(within(dialog).getAllByLabelText(/^PIN digit /)).toHaveLength(6);
    await u.click(within(dialog).getAllByLabelText(/^PIN digit /)[0]!);
    await u.keyboard('246802');
    await u.click(within(dialog).getByRole('button', { name: 'Add staff' }));

    await waitFor(() => expect(created).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
  it('checks the form before sending', async () => {
    renderPage();
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add staff' }));
    const dialog = await screen.findByRole('dialog');
    await u.click(within(dialog).getByRole('button', { name: 'Add staff' }));

    expect(await within(dialog).findByText('Enter a name')).toBeDefined();
    expect(within(dialog).getByText('Enter all 4 digits of the PIN')).toBeDefined();
    // Staff need no phone; an Owner does.
    expect(within(dialog).queryByText(/phone/i, { selector: '[data-part=error-text]' })).toBeNull();
    await choose(u, 'Role', 'Owner', dialog);
    await u.click(within(dialog).getByRole('button', { name: 'Add staff' }));
    expect(await within(dialog).findByText('An Owner needs a phone number: their recovery code goes with it.')).toBeDefined();
  });
  it('adds a cashier with no phone number', async () => {
    const created = vi.fn(() => ({ data: { createUser: { ...CASHIER, id: 'u-5', name: 'Juma', phone: null } } }));
    renderPage([
      { request: { query: CreateStaffDocument, variables: { input: { name: 'Juma', phone: null, role: 'CASHIER', pin: '2468' } } }, result: created },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add staff' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByPlaceholderText('Full name'), 'Juma');
    await u.click(within(dialog).getAllByLabelText(/^PIN digit /)[0]!);
    await u.keyboard('2468');
    await u.click(within(dialog).getByRole('button', { name: 'Add staff' }));

    await waitFor(() => expect(created).toHaveBeenCalled());
  });
  it('shows a duplicate phone from the server under the phone field', async () => {
    renderPage([
      {
        request: {
          query: CreateStaffDocument,
          variables: { input: { name: 'Baraka', phone: '+255712345678', role: 'CASHIER', pin: '2468' } },
        },
        result: {
          errors: [
            {
              message: 'A user with this phone number already exists.',
              extensions: { code: 'BAD_USER_INPUT', issues: [{ path: 'phone', message: 'A user with this phone number already exists.' }] },
            },
          ],
        },
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Add staff' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByPlaceholderText('Full name'), 'Baraka');
    await u.type(within(dialog).getByLabelText('Phone number (optional; Owners need one)'), '712345678');
    await u.click(within(dialog).getAllByLabelText(/^PIN digit /)[0]!);
    await u.keyboard('2468');
    await u.click(within(dialog).getByRole('button', { name: 'Add staff' }));

    expect(await within(dialog).findByText('A user with this phone number already exists.')).toBeDefined();
  });
  it("removes a staff member's phone when the box is cleared", async () => {
    const updated = vi.fn(() => ({ data: { updateUser: { ...CASHIER, phone: null } } }));
    renderPage([
      {
        request: { query: UpdateStaffDocument, variables: { id: 'u-2', input: { name: 'Asha Juma', phone: null, role: 'CASHIER' } } },
        result: updated,
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Edit Asha Juma' }));
    const dialog = await screen.findByRole('dialog');
    await u.clear(within(dialog).getByLabelText('Phone number (optional; Owners need one)'));
    await u.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(updated).toHaveBeenCalled());
  });
  it('sets a new PIN for a staff member', async () => {
    const updated = vi.fn(() => ({ data: { updateUser: CASHIER } }));
    renderPage([
      { request: { query: UpdateStaffDocument, variables: { id: 'u-2', input: { pin: '135790' } } }, result: updated },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'New PIN for Asha Juma' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/logs them out of every device/)).toBeDefined();
    await u.click(within(dialog).getByRole('radio', { name: /6 digits/ }));
    await u.click(within(dialog).getAllByLabelText(/^New PIN digit /)[0]!);
    await u.keyboard('135790');
    await u.click(within(dialog).getByRole('button', { name: 'Set new PIN' }));

    await waitFor(() => expect(updated).toHaveBeenCalled());
  });

  it('lists links not used yet, and cancels one', async () => {
    const cancelled = vi.fn(() => ({ data: { cancelInvite: { __typename: 'Invite' as const, id: 'i-1' } } }));
    renderWithProviders(<StaffPage />, [
      meMock('OWNER'),
      staffMock(),
      invitesMock([invite()]),
      { request: { query: CancelInviteDocument, variables: { id: 'i-1' } }, result: cancelled },
      invitesMock(),
    ]);
    const row = await screen.findByTestId('invite-row');
    expect(within(row).getByText('Rehema')).toBeDefined();
    expect(within(row).getByText('Joining')).toBeDefined();
    await user().click(within(row).getByRole('button', { name: 'Cancel the link for Rehema' }));

    await waitFor(() => expect(cancelled).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByTestId('invite-row')).toBeNull());
  });

  it('shows why a deactivation was refused', async () => {
    renderPage([
      {
        request: { query: DeactivateStaffDocument, variables: { id: 'u-2' } },
        result: {
          errors: [
            {
              message: 'The shop must keep at least one active Owner.',
              extensions: { code: 'BAD_USER_INPUT', issues: [{ path: 'active', message: 'The shop must keep at least one active Owner.' }] },
            },
          ],
        },
      },
    ]);
    const u = user();
    await u.click(await screen.findByRole('button', { name: 'Deactivate Asha Juma' }));
    const dialog = await screen.findByRole('dialog');
    await u.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    expect(await within(dialog).findByText('The shop must keep at least one active Owner.')).toBeDefined();
  });
});
