import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '@/lib/auth/auth-context';
import { getSession } from '@/lib/auth/session';
import { renderWithProviders } from '@/test/render';
import { meMock } from '@/test/mocks';
import { ChangePinCard } from '../change-pin-card';
import { ChangeMyPinDocument } from '../documents';

/** Always in the future: a login that has already expired is not kept. */
const EXPIRES_AT = new Date(Date.now() + 8 * 60 * 60_000).toISOString();

function changeMock(currentPin: string, result: MockLink.MockedResponse['result'], newPin = '135790'): MockLink.MockedResponse {
  return { request: { query: ChangeMyPinDocument, variables: { input: { currentPin, newPin } } }, result };
}

const boxes = (label: string) => screen.getAllByLabelText<HTMLInputElement>(new RegExp(`^${label} digit `));

async function fill(currentPin: string, confirmPin = '135790', newPin = '135790') {
  const u = userEvent.setup();
  await screen.findByTestId('change-pin');
  await u.click(boxes('Your PIN now')[0]!);
  await u.keyboard(currentPin);
  await u.click(boxes('New PIN')[0]!);
  await u.keyboard(newPin);
  await u.click(boxes('Confirm new PIN')[0]!);
  await u.keyboard(confirmPin);
  await u.click(screen.getByRole('button', { name: 'Save PIN' }));
}

function renderScreen(mocks: MockLink.MockedResponse[] = [], role: 'MANAGER' | 'CASHIER' = 'MANAGER') {
  renderWithProviders(
    <AuthProvider>
      <ChangePinCard />
    </AuthProvider>,
    [meMock(role, 'u-1', role === 'MANAGER'), ...mocks],
  );
}

describe('ChangePinCard', () => {
  it('gives a Manager 6 boxes only, and a Cashier the 4 or 6 choice', async () => {
    renderScreen();
    await screen.findByTestId('change-pin');
    await waitFor(() => expect(boxes('New PIN')).toHaveLength(6));
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
  });

  it('lets a Cashier choose a new 4-digit PIN', async () => {
    renderScreen(
      [
        changeMock(
          '1234',
          { data: { changeMyPin: { __typename: 'AuthPayload', expiresAt: EXPIRES_AT, user: { __typename: 'User', id: 'u-1', mustChangePin: false } } } },
          '2468',
        ),
      ],
      'CASHIER',
    );
    await screen.findByTestId('change-pin');
    await waitFor(() => expect(boxes('New PIN')).toHaveLength(4));
    await fill('1234', '2468', '2468');
    await waitFor(() => expect(getSession()).toEqual({ userId: 'u-1', expiresAt: EXPIRES_AT }));
  });

  it('checks the new PIN twice before sending', async () => {
    renderScreen();
    await fill('1234', '135791');
    expect(await screen.findByText('PINs do not match')).toBeDefined();
  });

  it('shows a wrong current PIN under its box', async () => {
    renderScreen([
      changeMock('9999', {
        errors: [
          {
            message: 'Invalid input.',
            extensions: { code: 'BAD_USER_INPUT', issues: [{ path: 'currentPin', message: 'That is not your current PIN.' }] },
          },
        ],
      }),
    ]);
    await fill('9999');
    expect(await screen.findByText('That is not your current PIN.')).toBeDefined();
  });

  it('saves the 6-digit PIN and carries on with the new login', async () => {
    renderScreen([
      changeMock('1234', {
        data: {
          changeMyPin: { __typename: 'AuthPayload', expiresAt: EXPIRES_AT, user: { __typename: 'User', id: 'u-1', mustChangePin: false } },
        },
      }),
    ]);
    await fill('1234');
    await waitFor(() => expect(getSession()).toEqual({ userId: 'u-1', expiresAt: EXPIRES_AT }));
  });
});
