import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { MeQuery } from '@/gql/graphql';
import { AuthProvider } from '@/lib/auth/auth-context';
import { getSession } from '@/lib/auth/session';
import { renderWithProviders } from '@/test/render';
import { LoginDocument } from '../documents';
import { LockScreen } from '../lock-screen';

// next/image needs the build's image sizes, which tests do not have.
vi.mock('@/components/logo', () => ({ Logo: () => null }));

/** Always in the future: a login that has already expired is not kept. */
const EXPIRES_AT = new Date(Date.now() + 8 * 60 * 60_000).toISOString();
const WRONG = 'Wrong PIN. After 5 wrong PINs in a row the account is locked: 15 minutes, then 1 hour, then 24 hours.';

const me = (role: MeQuery['me']['role']): MeQuery['me'] => ({
  id: 'u-1',
  name: 'Baraka John',
  phone: '+255754111002',
  role,
  mustChangePin: false,
  hasRecoveryCode: false,
});

function loginMock(pin: string, result: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return { request: { query: LoginDocument, variables: { input: { userId: 'u-1', pin } } }, result };
}

function renderLock(role: MeQuery['me']['role'], mocks: MockLink.MockedResponse[] = []) {
  const onUnlocked = vi.fn();
  const onSwitchUser = vi.fn();
  renderWithProviders(
    <AuthProvider>
      <LockScreen me={me(role)} onUnlocked={onUnlocked} onSwitchUser={onSwitchUser} />
    </AuthProvider>,
    mocks,
  );
  return { onUnlocked, onSwitchUser };
}

const pinBoxes = () => screen.getAllByLabelText<HTMLInputElement>(/^Enter PIN digit /);

async function typePin(pin: string) {
  const u = userEvent.setup();
  await u.click(pinBoxes()[0]!);
  await u.keyboard(pin);
  await u.click(screen.getByRole('button', { name: /Unlock/ }));
}

describe('LockScreen', () => {
  it('unlocks only with the PIN of the person logged in, checked by the server', async () => {
    const { onUnlocked } = renderLock('CASHIER', [
      loginMock('9999', { errors: [{ message: WRONG, extensions: { code: 'UNAUTHENTICATED' } }] }),
      loginMock('1234', { data: { login: { __typename: 'AuthPayload', expiresAt: EXPIRES_AT, user: { __typename: 'User', id: 'u-1' } } } }),
    ]);
    expect(screen.getByText('Enter your PIN to carry on. The screen locks after 10 minutes without use.')).toBeDefined();

    await typePin('9999');
    expect(await screen.findByText(WRONG)).toBeDefined();
    expect(pinBoxes().map((box) => box.value).join('')).toBe('');
    expect(onUnlocked).not.toHaveBeenCalled();

    await typePin('1234');
    await waitFor(() => expect(onUnlocked).toHaveBeenCalled());
    expect(getSession()).toEqual({ userId: 'u-1', expiresAt: EXPIRES_AT });
  });

  it('asks a Manager for 6 digits, and lets someone else switch user', async () => {
    const { onSwitchUser } = renderLock('MANAGER');
    expect(pinBoxes()).toHaveLength(6);
    await userEvent.setup().click(screen.getByRole('button', { name: /Switch user/ }));
    expect(onSwitchUser).toHaveBeenCalled();
  });
});
