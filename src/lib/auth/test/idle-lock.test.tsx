import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCK_AFTER_MS, useIdleLock } from '../idle-lock';

function Till() {
  const screenLock = useIdleLock(true);
  return (
    <div>
      <p>{screenLock.locked ? 'locked' : 'open'}</p>
      <button onClick={screenLock.lock}>Lock</button>
      <button onClick={screenLock.unlock}>Unlock</button>
    </div>
  );
}

const state = () => screen.getByText(/^(locked|open)$/).textContent;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useIdleLock', () => {
  it('locks after 5 minutes without a tap or key press, and stays open while someone uses the app', () => {
    render(<Till />);
    expect(state()).toBe('open');

    for (let minute = 0; minute < 8; minute += 1) {
      wait(60_000);
      fireEvent.keyDown(window, { key: 'a' });
    }
    expect(state()).toBe('open');

    wait(LOCK_AFTER_MS + 10_000);
    expect(state()).toBe('locked');
  });

  it('does not let the first touch after the time is up slip past the lock', () => {
    render(<Till />);
    vi.setSystemTime(Date.now() + LOCK_AFTER_MS + 1_000);
    fireEvent.pointerDown(window);
    expect(state()).toBe('locked');
  });

  it('stays locked after a reload, and a page opened after a long break is locked at once', () => {
    const { unmount } = render(<Till />);
    fireEvent.click(screen.getByRole('button', { name: 'Lock' }));
    unmount();
    render(<Till />);
    expect(state()).toBe('locked');

    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
    expect(state()).toBe('open');
    window.localStorage.setItem('pmt.lastActive', String(Date.now() - LOCK_AFTER_MS - 60_000));
    window.localStorage.removeItem('pmt.locked');
    render(<Till />);
    expect(screen.getAllByText(/^(locked|open)$/)[1]?.textContent).toBe('locked');
  });
});
