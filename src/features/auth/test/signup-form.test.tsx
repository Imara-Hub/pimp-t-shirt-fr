import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { SetupStatusDocument, SignUpOwnerDocument } from '../documents';
import { SetupGate } from '../setup-gate';
import { SignupForm } from '../signup-form';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

function statusMock(needsSetup: boolean): MockLink.MockedResponse {
  return {
    request: { query: SetupStatusDocument },
    result: { data: { setupStatus: { __typename: 'SetupStatus', needsSetup } } },
  };
}

const EXPIRES_AT = '2026-12-16T21:00:00.000Z';
const INPUT = { name: 'Neema Mushi', phone: '+255754000000', pin: '135790' };

const boxes = (label: string) => screen.getAllByLabelText<HTMLInputElement>(new RegExp(`^${label} digit `));

function signUpMock(result: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return { request: { query: SignUpOwnerDocument, variables: { input: INPUT } }, result };
}

async function fillAndSubmit(confirmPin = '135790') {
  const user = userEvent.setup();
  await user.type(screen.getByPlaceholderText('Your full name'), 'Neema Mushi');
  await user.type(screen.getByPlaceholderText('712 345 678'), '754 000 000');
  await user.click(boxes('Choose a 6-digit PIN')[0]!);
  await user.keyboard('135790');
  await user.click(boxes('Confirm PIN')[0]!);
  await user.keyboard(confirmPin);
  await user.click(screen.getByRole('button', { name: /Create account/ }));
}

describe('SignupForm', () => {
  it('creates the Owner, shows the recovery code once, and goes in only once it is written down', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<SignupForm onSuccess={onSuccess} />, [
      signUpMock({
        data: {
          signUpOwner: {
            __typename: 'AuthPayload',
            user: { __typename: 'User', id: 'u-1' },
            expiresAt: EXPIRES_AT,
            recoveryCode: '7K3M-Q9TD-2XHC-WP4R',
          },
        },
      }),
    ]);

    await fillAndSubmit();

    expect(await screen.findByText('7K3M-Q9TD-2XHC-WP4R')).toBeDefined();
    const go = screen.getByRole('button', { name: 'Continue to the shop' });
    expect(go).toHaveProperty('disabled', true);
    const user = userEvent.setup();
    await user.click(screen.getByLabelText('I have written it down'));
    await user.click(go);
    expect(onSuccess).toHaveBeenCalledWith({ userId: 'u-1', expiresAt: EXPIRES_AT });
  });

  it('shows the server message when the shop is already set up', async () => {
    renderWithProviders(<SignupForm onSuccess={vi.fn()} />, [
      signUpMock({
        errors: [{ message: 'The shop is already set up. Log in instead.', extensions: { code: 'FORBIDDEN' } }],
      }),
    ]);

    await fillAndSubmit();

    expect(await screen.findByText('The shop is already set up. Log in instead.')).toBeDefined();
  });

  it('moves on to login when someone else set the shop up first', async () => {
    renderWithProviders(
      <SetupGate when="needs-setup" redirectTo="/login">
        <SignupForm onSuccess={vi.fn()} />
      </SetupGate>,
      [
        statusMock(true),
        signUpMock({
          errors: [{ message: 'The shop is already set up. Log in instead.', extensions: { code: 'FORBIDDEN' } }],
        }),
        statusMock(false),
      ],
    );
    await screen.findByPlaceholderText('Your full name');

    await fillAndSubmit();

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });

  it('does not send PINs that do not match', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<SignupForm onSuccess={onSuccess} />);

    await fillAndSubmit('135791');

    expect(await screen.findByText('PINs do not match')).toBeDefined();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe('SignupForm PIN fields', () => {
  it('shows each PIN with its own eye button', async () => {
    renderWithProviders(<SignupForm onSuccess={vi.fn()} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Show Choose a 6-digit PIN' }));
    expect(boxes('Choose a 6-digit PIN').every((box) => box.type !== 'password')).toBe(true);
    expect(boxes('Confirm PIN').every((box) => box.type === 'password')).toBe(true);
  });

  it("asks the Owner for 6 digits, with no 4-digit choice: the Owner can see and change everything", () => {
    renderWithProviders(<SignupForm onSuccess={vi.fn()} />);
    expect(screen.queryByRole('radio', { name: '4 digits' })).toBeNull();
    expect(boxes('Choose a 6-digit PIN')).toHaveLength(6);
    expect(boxes('Confirm PIN')).toHaveLength(6);
  });
});
