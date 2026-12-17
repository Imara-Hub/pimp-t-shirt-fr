import { describe, expect, it, vi } from 'vitest';
import { clearSession, getSession, msUntilExpiry, saveSession, subscribe, type Session } from '../session';

const inOneHour = (): Session => ({ token: 'abc', expiresAt: new Date(Date.now() + 3_600_000).toISOString() });

describe('session store', () => {
  it('saves, reads and clears a session', () => {
    const session = inOneHour();
    saveSession(session);
    expect(getSession()).toEqual(session);
    clearSession();
    expect(getSession()).toBeNull();
  });

  it('returns the same object until the stored value changes', () => {
    saveSession(inOneHour());
    expect(getSession()).toBe(getSession());
  });

  it('ignores a corrupt or wrongly shaped value', () => {
    window.localStorage.setItem('pmt.session', '{not json');
    expect(getSession()).toBeNull();
    window.localStorage.setItem('pmt.session', JSON.stringify({ token: 1 }));
    expect(getSession()).toBeNull();
  });

  it('tells subscribers about saves, clears and changes from other tabs', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    saveSession(inOneHour());
    clearSession();
    window.dispatchEvent(new StorageEvent('storage', { key: 'pmt.session' }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }));
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    saveSession(inOneHour());
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('keeps the session for this tab when the browser blocks storage', () => {
    const blocked = () => {
      throw new DOMException('Storage is blocked', 'SecurityError');
    };
    const spies = [
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked),
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked),
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked),
    ];
    try {
      const session = inOneHour();
      saveSession(session);
      expect(getSession()).toEqual(session);
      clearSession();
      expect(getSession()).toBeNull();
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  });

  it('counts the time left, and none for an ended or unreadable expiry', () => {
    const now = Date.parse('2026-12-16T10:00:00Z');
    expect(msUntilExpiry({ token: 'abc', expiresAt: '2026-12-16T10:01:00Z' }, now)).toBe(60_000);
    expect(msUntilExpiry({ token: 'abc', expiresAt: '2026-12-16T09:00:00Z' }, now)).toBe(0);
    expect(msUntilExpiry({ token: 'abc', expiresAt: 'soon' }, now)).toBe(0);
  });
});
