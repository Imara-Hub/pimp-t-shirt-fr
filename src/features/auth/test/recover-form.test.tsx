import type { MockLink } from '@apollo/client/testing';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { RecoverOwnerPinDocument } from '../documents';
import { RecoverForm } from '../recover-form';

const EXPIRES_AT = '2026-12-20T09:00:00.000Z';
const REFUSED = 'That phone number and recovery code do not match an Owner.';

function recoverMock(result: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return {
    request: {
      query: RecoverOwnerPinDocument,
      variables: { input: { phone: '+255754000000', recoveryCode: '7k3m q9td 2xhc wp4r', newPin: '246802' } },
    },
    result,
  };
}

const boxes = (label: string) => screen.getAllByLabelText<HTMLInputElement>(new RegExp(`^${label} digit `));

async function fill(confirmPin = '246802') {
  const u = userEvent.setup();
  await u.type(screen.getByPlaceholderText('712 345 678'), '754 000 000');
  await u.type(screen.getByPlaceholderText('XXXX-XXXX-XXXX-XXXX'), '7k3m q9td 2xhc wp4r');
  await u.click(boxes('New 6-digit PIN')[0]!);
  await u.keyboard('246802');
  await u.click(boxes('Confirm new PIN')[0]!);
  await u.keyboard(confirmPin);
  await u.click(screen.getByRole('button', { name: /Set new PIN/ }));
  return u;
}

describe('RecoverForm', () => {
  it('checks the form before sending', async () => {
    renderWithProviders(<RecoverForm onSuccess={vi.fn()} />);
    await userEvent.setup().click(screen.getByRole('button', { name: /Set new PIN/ }));
    expect(await screen.findByText('Enter your recovery code')).toBeDefined();
    expect(screen.getAllByText('Enter all 6 digits of the PIN').length).toBeGreaterThan(0);
  });

  it('shows the server answer for a wrong code', async () => {
    renderWithProviders(<RecoverForm onSuccess={vi.fn()} />, [
      recoverMock({ errors: [{ message: REFUSED, extensions: { code: 'UNAUTHENTICATED' } }] }),
    ]);
    await fill();
    expect(await screen.findByText(REFUSED)).toBeDefined();
  });

  it('sets the new PIN, shows the new recovery code, then goes in', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<RecoverForm onSuccess={onSuccess} />, [
      recoverMock({
        data: {
          recoverOwnerPin: {
            __typename: 'AuthPayload',
            expiresAt: EXPIRES_AT,
            recoveryCode: 'NEW0-CODE-NEW0-CODE',
            user: { __typename: 'User', id: 'u-1' },
          },
        },
      }),
    ]);
    const u = await fill();
    expect(await screen.findByText('NEW0-CODE-NEW0-CODE')).toBeDefined();
    expect(onSuccess).not.toHaveBeenCalled();
    await u.click(screen.getByLabelText('I have written it down'));
    await u.click(screen.getByRole('button', { name: 'Continue to the shop' }));
    expect(onSuccess).toHaveBeenCalledWith({ userId: 'u-1', expiresAt: EXPIRES_AT });
  });
});
