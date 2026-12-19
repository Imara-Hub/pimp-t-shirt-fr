import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/lib/auth/auth-context';
import { getSession } from '@/lib/auth/session';
import { renderWithProviders } from '@/test/render';
import { ChangePinScreen } from '../change-pin-screen';
import { ChangeMyPinDocument } from '../documents';

const EXPIRES_AT = '2026-12-20T09:00:00.000Z';

function changeMock(currentPin: string, result: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return { request: { query: ChangeMyPinDocument, variables: { input: { currentPin, newPin: '135790' } } }, result };
}

const boxes = (label: string) => screen.getAllByLabelText<HTMLInputElement>(new RegExp(`^${label} digit `));

async function fill(currentPin: string, confirmPin = '135790') {
  const u = userEvent.setup();
  await u.click(boxes('Your PIN now')[0]!);
  await u.keyboard(currentPin);
  await u.click(boxes('New 6-digit PIN')[0]!);
  await u.keyboard('135790');
  await u.click(boxes('Confirm new PIN')[0]!);
  await u.keyboard(confirmPin);
  await u.click(screen.getByRole('button', { name: 'Save PIN' }));
}

function renderScreen(mocks: MockLink.MockedResponse[] = []) {
  renderWithProviders(
    <AuthProvider>
      <ChangePinScreen onSignOut={vi.fn()} />
    </AuthProvider>,
    mocks,
  );
}

describe('ChangePinScreen', () => {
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
