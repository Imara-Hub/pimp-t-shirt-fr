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
const INPUT = { name: 'Neema Mushi', phone: '+255754000000', pin: '1234' };

const boxes = (label: string) => screen.getAllByLabelText<HTMLInputElement>(new RegExp(`^${label} digit `));

function signUpMock(result: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return { request: { query: SignUpOwnerDocument, variables: { input: INPUT } }, result };
}

async function fillAndSubmit(confirmPin = '1234') {
  const user = userEvent.setup();
  await user.type(screen.getByPlaceholderText('Your full name'), 'Neema Mushi');
  await user.type(screen.getByPlaceholderText('712 345 678'), '754 000 000');
  await user.click(boxes('Enter PIN')[0]!);
  await user.keyboard('1234');
  await user.click(boxes('Confirm PIN')[0]!);
  await user.keyboard(confirmPin);
  await user.click(screen.getByRole('button', { name: /Create account/ }));
}

describe('SignupForm', () => {
  it('creates the Owner and hands back the session', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<SignupForm onSuccess={onSuccess} />, [
      signUpMock({ data: { signUpOwner: { __typename: 'AuthPayload', token: 'jwt-token', expiresAt: EXPIRES_AT } } }),
    ]);

    await fillAndSubmit();

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith({ token: 'jwt-token', expiresAt: EXPIRES_AT }));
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

    await fillAndSubmit('4321');

    expect(await screen.findByText('PINs do not match')).toBeDefined();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe('SignupForm PIN fields', () => {
  it('shows each PIN with its own eye button', async () => {
    renderWithProviders(<SignupForm onSuccess={vi.fn()} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Show Enter PIN' }));
    expect(boxes('Enter PIN').every((box) => box.type !== 'password')).toBe(true);
    expect(boxes('Confirm PIN').every((box) => box.type === 'password')).toBe(true);
  });

  it('changes both PINs to 6 boxes with one switch', async () => {
    renderWithProviders(<SignupForm onSuccess={vi.fn()} />);
    await userEvent.setup().click(screen.getByRole('radio', { name: '6 digits' }));
    expect(screen.getByRole('radio', { name: '6 digits' }).getAttribute('aria-checked')).toBe('true');
    expect(boxes('Enter PIN')).toHaveLength(6);
    expect(boxes('Confirm PIN')).toHaveLength(6);
  });
});
