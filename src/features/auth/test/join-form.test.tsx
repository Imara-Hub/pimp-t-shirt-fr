import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { InviteKind, Role } from '@/gql/graphql';
import { AcceptInviteDocument, JoinInviteDocument } from '@/features/staff/documents';
import { renderWithProviders } from '@/test/render';
import { JoinForm } from '../join-form';

const EXPIRES_AT = '2026-12-20T09:00:00.000Z';
const GONE = 'This link has expired or was already used. Ask the Owner for a new one.';

function inviteMock(kind: InviteKind, role: Role, name = 'Asha Juma'): MockLink.MockedResponse {
  return {
    request: { query: JoinInviteDocument, variables: { token: 'tok-1' } },
    result: { data: { invite: { __typename: 'Invite', kind, name, role } } },
  };
}

function acceptMock(input: { phone: string | null; pin: string }, result: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return { request: { query: AcceptInviteDocument, variables: { input: { token: 'tok-1', ...input } } }, result };
}

const accepted = { data: { acceptInvite: { __typename: 'AuthPayload', expiresAt: EXPIRES_AT, user: { __typename: 'User', id: 'u-2' } } } };

const boxes = (label: string) => screen.getAllByLabelText<HTMLInputElement>(new RegExp(`^${label} digit `));

async function typePins(u: ReturnType<typeof userEvent.setup>, pin: string, confirmPin = pin) {
  await u.click(boxes('Choose a PIN')[0]!);
  await u.keyboard(pin);
  await u.click(boxes('Type the PIN again')[0]!);
  await u.keyboard(confirmPin);
}

describe('JoinForm', () => {
  it('greets the new person, takes their own phone and PIN, and logs them in', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<JoinForm token="tok-1" onSuccess={onSuccess} />, [
      inviteMock('JOIN', 'CASHIER'),
      acceptMock({ phone: '+255712345678', pin: '2468' }, accepted),
    ]);
    expect(await screen.findByText('Welcome, Asha Juma')).toBeDefined();
    expect(screen.getByText(/joining as Cashier/)).toBeDefined();
    const u = userEvent.setup();
    await u.type(screen.getByPlaceholderText('712 345 678'), '712 345 678');
    await typePins(u, '2468');
    await u.click(screen.getByRole('button', { name: /Join/ }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith({ userId: 'u-2', expiresAt: EXPIRES_AT }));
  });

  it('checks that both PINs match before sending', async () => {
    renderWithProviders(<JoinForm token="tok-1" onSuccess={vi.fn()} />, [inviteMock('JOIN', 'CASHIER')]);
    await screen.findByText('Welcome, Asha Juma');
    const u = userEvent.setup();
    await typePins(u, '2468', '1357');
    await u.click(screen.getByRole('button', { name: /Join/ }));

    expect(await screen.findByText('PINs do not match')).toBeDefined();
    expect(screen.queryByText('Phone number is required')).toBeNull();
  });

  it('lets staff join with no phone number', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<JoinForm token="tok-1" onSuccess={onSuccess} />, [
      inviteMock('JOIN', 'CASHIER'),
      acceptMock({ phone: null, pin: '2468' }, accepted),
    ]);
    await screen.findByText('Welcome, Asha Juma');
    expect(screen.getByLabelText('Phone number (optional)')).toBeDefined();
    const u = userEvent.setup();
    await typePins(u, '2468');
    await u.click(screen.getByRole('button', { name: /Join/ }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it('asks a Manager for 6 digits only, and a reset link for no phone', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<JoinForm token="tok-1" onSuccess={onSuccess} />, [
      inviteMock('PIN_RESET', 'MANAGER', 'Baraka'),
      acceptMock({ phone: null, pin: '246802' }, accepted),
    ]);
    expect(await screen.findByText('New PIN for Baraka')).toBeDefined();
    expect(screen.queryByPlaceholderText('712 345 678')).toBeNull();
    expect(screen.queryByRole('radio', { name: '4 digits' })).toBeNull();
    expect(boxes('Choose a PIN')).toHaveLength(6);
    const u = userEvent.setup();
    await typePins(u, '246802');
    await u.click(screen.getByRole('button', { name: /Save PIN/ }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });

  it('says when a link no longer works', async () => {
    renderWithProviders(<JoinForm token="tok-1" onSuccess={vi.fn()} />, [
      {
        request: { query: JoinInviteDocument, variables: { token: 'tok-1' } },
        result: { errors: [{ message: GONE, extensions: { code: 'NOT_FOUND' } }] },
      },
    ]);
    expect(await screen.findByText('This link no longer works')).toBeDefined();
    expect(screen.getByText(GONE)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Go to login' }).getAttribute('href')).toBe('/login');
  });
});
