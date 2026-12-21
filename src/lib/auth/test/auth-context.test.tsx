import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../auth-context';
import { saveSession } from '../session';

function ShowSession() {
  const { session, ready } = useAuth();
  return <p>{ready ? (session?.userId ?? 'signed out') : 'loading'}</p>;
}

describe('AuthProvider', () => {
  it('reads the stored session', () => {
    saveSession({ userId: 'abc', expiresAt: new Date(Date.now() + 60_000).toISOString() });
    render(<AuthProvider><ShowSession /></AuthProvider>);
    expect(screen.getByText('abc')).toBeDefined();
  });

  it('signs out when the token expires', () => {
    vi.useFakeTimers();
    try {
      saveSession({ userId: 'abc', expiresAt: new Date(Date.now() + 60_000).toISOString() });
      render(<AuthProvider><ShowSession /></AuthProvider>);
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText('signed out')).toBeDefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not sign out early when the expiry is beyond the timer limit', () => {
    vi.useFakeTimers();
    try {
      saveSession({ userId: 'abc', expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString() });
      render(<AuthProvider><ShowSession /></AuthProvider>);
      act(() => vi.advanceTimersByTime(2 ** 31));
      expect(screen.getByText('abc')).toBeDefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('signs out at once if the stored session has already expired', () => {
    saveSession({ userId: 'abc', expiresAt: new Date(Date.now() - 1_000).toISOString() });
    vi.useFakeTimers();
    try {
      render(<AuthProvider><ShowSession /></AuthProvider>);
      act(() => vi.runAllTimers());
      expect(screen.getByText('signed out')).toBeDefined();
      expect(window.localStorage.length).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('follows a logout in another tab', () => {
    saveSession({ userId: 'abc', expiresAt: new Date(Date.now() + 60_000).toISOString() });
    render(<AuthProvider><ShowSession /></AuthProvider>);
    act(() => {
      window.localStorage.clear();
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    });
    expect(screen.getByText('signed out')).toBeDefined();
  });
});
