import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { LoginDocument } from '../documents';
import { LoginForm } from '../login-form';

const EXPIRES_AT = '2026-12-16T21:00:00.000Z';

function loginMock(pin: string, response: MockLink.MockedResponse['result']): MockLink.MockedResponse {
  return {
    request: { query: LoginDocument, variables: { input: { phone: '+255712345678', pin } } },
    result: response,
  };
}

const pinBoxes = () => screen.getAllByLabelText<HTMLInputElement>(/^Enter PIN digit /);
const pinValue = () => pinBoxes().map((box) => box.value).join('');

async function fillAndSubmit(phone: string, pin: string) {
  const user = userEvent.setup();
  if (phone) await user.type(screen.getByLabelText('Phone number'), phone);
  if (pin) {
    await user.click(pinBoxes()[0]!);
    await user.keyboard(pin);
  }
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('LoginForm', () => {
  it('logs in and hands back the session', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<LoginForm onSuccess={onSuccess} />, [
      loginMock('1234', {
        data: {
          login: {
            __typename: 'AuthPayload',
            user: { __typename: 'User', id: 'u-1' },
            expiresAt: EXPIRES_AT,
          },
        },
      }),
    ]);

    await fillAndSubmit('0712 345 678', '1234');

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith({ userId: 'u-1', expiresAt: EXPIRES_AT }));
  });

  it('shows mistakes before calling the server', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<LoginForm onSuccess={onSuccess} />);

    await fillAndSubmit('12345', '12');

    expect(await screen.findByText('Enter a valid phone number')).toBeDefined();
    expect(screen.getByText('Enter all 4 digits of the PIN')).toBeDefined();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('shows the server message for a wrong PIN and clears the PIN', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, [
      loginMock('9999', {
        errors: [{ message: 'Invalid phone number or PIN.', extensions: { code: 'UNAUTHENTICATED' } }],
      }),
    ]);

    await fillAndSubmit('0712345678', '9999');

    expect(await screen.findByText('Invalid phone number or PIN.')).toBeDefined();
    expect(pinValue()).toBe('');
  });

  it('shows the lockout message', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, [
      loginMock('9999', {
        errors: [
          { message: 'Too many wrong PINs. Try again in 15 minutes.', extensions: { code: 'UNAUTHENTICATED' } },
        ],
      }),
    ]);

    await fillAndSubmit('0712345678', '9999');

    expect(await screen.findByText('Too many wrong PINs. Try again in 15 minutes.')).toBeDefined();
  });

  it('shows the too-many-attempts message', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, [
      loginMock('1234', {
        errors: [{ message: 'Too many attempts, try again in a minute.', extensions: { code: 'RATE_LIMITED' } }],
      }),
    ]);

    await fillAndSubmit('0712345678', '1234');

    expect(await screen.findByText('Too many attempts, try again in a minute.')).toBeDefined();
  });

  it('keeps only digits in the PIN field', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />);
    const user = userEvent.setup();
    await user.click(pinBoxes()[0]!);
    await user.keyboard('12ab34');
    expect(pinValue()).toBe('1234');
  });
});

describe('LoginForm PIN visibility', () => {
  it('shows and hides the PIN', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />);
    const user = userEvent.setup();
    expect(pinBoxes().every((box) => box.type === 'password')).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Show Enter PIN' }));
    expect(pinBoxes().some((box) => box.type === 'password')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Hide Enter PIN' }));
    expect(pinBoxes().every((box) => box.type === 'password')).toBe(true);
  });
});

describe('LoginForm phone number', () => {
  it('says the phone number is required when it is empty', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />);
    await fillAndSubmit('', '1234');
    expect(await screen.findByText('Phone number is required')).toBeDefined();
  });
});

describe('LoginForm PIN length', () => {
  it('shows 4 boxes by default and 6 after choosing 6 digits', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />);
    expect(pinBoxes()).toHaveLength(4);
    await userEvent.setup().click(screen.getByRole('radio', { name: '6 digits' }));
    expect(pinBoxes()).toHaveLength(6);
  });

  it('logs in with a 6 digit PIN', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<LoginForm onSuccess={onSuccess} />, [
      loginMock('123456', {
        data: { login: { __typename: 'AuthPayload', user: { __typename: 'User', id: 'u-1' }, expiresAt: EXPIRES_AT } },
      }),
    ]);
    await userEvent.setup().click(screen.getByRole('radio', { name: '6 digits' }));
    await fillAndSubmit('0712345678', '123456');
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith({ userId: 'u-1', expiresAt: EXPIRES_AT }));
  });
});
