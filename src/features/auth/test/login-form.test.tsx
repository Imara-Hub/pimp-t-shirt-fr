import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { LoginDocument, LoginNamesDocument } from '../documents';
import { LoginForm } from '../login-form';

const EXPIRES_AT = '2026-12-16T21:00:00.000Z';
const WRONG = 'Wrong PIN. After 5 wrong PINs in a row the account is locked: 15 minutes, then 1 hour, then 24 hours.';

const namesMock: MockLink.MockedResponse = {
  request: { query: LoginNamesDocument },
  result: {
    data: {
      loginNames: [
        { __typename: 'LoginName', id: 'u-1', name: 'Asha Juma' },
        { __typename: 'LoginName', id: 'u-2', name: 'Neema Mushi' },
      ],
    },
  },
};

function loginMock(pin: string, response: MockLink.MockedResponse['result'], userId = 'u-1'): MockLink.MockedResponse {
  return { request: { query: LoginDocument, variables: { input: { userId, pin } } }, result: response };
}

const loggedIn = { data: { login: { __typename: 'AuthPayload', user: { __typename: 'User', id: 'u-1' }, expiresAt: EXPIRES_AT } } };

const pinBoxes = () => screen.getAllByLabelText<HTMLInputElement>(/^Enter PIN digit /);
const pinValue = () => pinBoxes().map((box) => box.value).join('');

function renderForm(mocks: MockLink.MockedResponse[] = [], onSuccess = vi.fn()) {
  renderWithProviders(<LoginForm onSuccess={onSuccess} />, [namesMock, ...mocks]);
  return onSuccess;
}

async function pick(name = 'Asha Juma') {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name }));
  return user;
}

async function typePinAndSubmit(user: ReturnType<typeof userEvent.setup>, pin: string) {
  if (pin) {
    await user.click(pinBoxes()[0]!);
    await user.keyboard(pin);
  }
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('LoginForm', () => {
  it('lists the names to tap; tapping one asks that person for their PIN and logs them in', async () => {
    const onSuccess = renderForm([loginMock('1234', loggedIn)]);
    expect(await screen.findByRole('button', { name: 'Neema Mushi' })).toBeDefined();
    expect(screen.queryByLabelText('Phone number')).toBeNull();

    const user = await pick();
    expect(screen.getByText('Hello, Asha Juma')).toBeDefined();
    await typePinAndSubmit(user, '1234');

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith({ userId: 'u-1', expiresAt: EXPIRES_AT }));
  });

  it('goes back to the names with "Not you?"', async () => {
    // The list is asked for afresh each time it shows.
    renderForm([namesMock]);
    const user = await pick();
    await user.click(screen.getByRole('button', { name: /Not you/ }));
    expect(await screen.findByRole('button', { name: 'Neema Mushi' })).toBeDefined();
  });

  it('checks the PIN before calling the server', async () => {
    const onSuccess = renderForm();
    const user = await pick();
    await typePinAndSubmit(user, '12');
    expect(await screen.findByText('Enter all 4 digits of the PIN')).toBeDefined();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('shows the server message for a wrong PIN and clears the PIN', async () => {
    renderForm([loginMock('9999', { errors: [{ message: WRONG, extensions: { code: 'UNAUTHENTICATED' } }] })]);
    const user = await pick();
    await typePinAndSubmit(user, '9999');
    expect(await screen.findByText(WRONG)).toBeDefined();
    expect(pinValue()).toBe('');
  });

  it('shows the too-many-attempts message', async () => {
    renderForm([
      loginMock('1234', { errors: [{ message: 'Too many attempts, try again in a minute.', extensions: { code: 'RATE_LIMITED' } }] }),
    ]);
    const user = await pick();
    await typePinAndSubmit(user, '1234');
    expect(await screen.findByText('Too many attempts, try again in a minute.')).toBeDefined();
  });

  it('keeps only digits, and logs in with 6 digits after choosing 6', async () => {
    const onSuccess = renderForm([loginMock('123456', loggedIn, 'u-2')]);
    const user = await pick('Neema Mushi');
    await user.click(pinBoxes()[0]!);
    await user.keyboard('12ab34');
    expect(pinValue()).toBe('1234');
    await user.click(screen.getByRole('radio', { name: '6 digits' }));
    expect(pinBoxes()).toHaveLength(6);
    await user.click(pinBoxes()[0]!);
    await user.keyboard('123456');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  });
});
