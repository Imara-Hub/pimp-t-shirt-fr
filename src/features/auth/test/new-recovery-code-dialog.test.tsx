import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { meMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';
import { NewRecoveryCodeDialog } from '../new-recovery-code-dialog';
import { NewRecoveryCodeDocument } from '../documents';

describe('NewRecoveryCodeDialog', () => {
  it('asks for the PIN, then shows the new code once', async () => {
    const onClose = vi.fn();
    renderWithProviders(<NewRecoveryCodeDialog onClose={onClose} />, [
      {
        request: { query: NewRecoveryCodeDocument, variables: { pin: '000000' } },
        result: {
          errors: [
            {
              message: 'Invalid input.',
              extensions: { code: 'BAD_USER_INPUT', issues: [{ path: 'pin', message: 'That is not your current PIN.' }] },
            },
          ],
        },
      },
      { request: { query: NewRecoveryCodeDocument, variables: { pin: '135790' } }, result: { data: { newRecoveryCode: 'AB12-CD34-EF56-GH78' } } },
      meMock('OWNER'),
    ]);
    const u = userEvent.setup();
    const pin = async (digits: string) => {
      await u.click((await screen.findAllByLabelText(/^Enter PIN digit /))[0]!);
      await u.keyboard(digits);
      await u.click(screen.getByRole('button', { name: 'Make a recovery code' }));
    };

    await u.click(await screen.findByRole('button', { name: 'Make a recovery code' }));
    expect(await screen.findByText('Enter all 6 digits of the PIN')).toBeDefined();

    await pin('000000');
    expect(await screen.findByText('That is not your current PIN.')).toBeDefined();

    await pin('135790');
    expect(await screen.findByText('AB12-CD34-EF56-GH78')).toBeDefined();
    await u.click(screen.getByLabelText('I have written it down'));
    await u.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
