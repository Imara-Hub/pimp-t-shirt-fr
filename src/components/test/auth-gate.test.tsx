import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/lib/auth/auth-context';
import { saveSession } from '@/lib/auth/session';
import { renderWithProviders } from '@/test/render';
import { AuthGate } from '../auth-gate';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

function renderGate(when: 'signed-in' | 'signed-out') {
  renderWithProviders(
    <AuthProvider>
      <AuthGate when={when} redirectTo="/elsewhere">
        <p>page</p>
      </AuthGate>
    </AuthProvider>,
  );
}

const signIn = () => saveSession({ userId: 'abc', expiresAt: new Date(Date.now() + 60_000).toISOString() });

describe('AuthGate', () => {
  beforeEach(() => replace.mockClear());

  it('shows a signed-in page to a logged-in user', () => {
    signIn();
    renderGate('signed-in');
    expect(screen.getByText('page')).toBeDefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it('sends a logged-out user away from a signed-in page', () => {
    renderGate('signed-in');
    expect(screen.queryByText('page')).toBeNull();
    expect(replace).toHaveBeenCalledWith('/elsewhere');
  });

  it('sends a logged-in user away from the login page', () => {
    signIn();
    renderGate('signed-out');
    expect(screen.queryByText('page')).toBeNull();
    expect(replace).toHaveBeenCalledWith('/elsewhere');
  });
});
