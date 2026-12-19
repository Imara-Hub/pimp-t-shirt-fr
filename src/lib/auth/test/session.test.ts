import { describe, expect, it, vi } from 'vitest';
import { clearSession, endSession, getSession, msUntilExpiry, saveSession, subscribe, type Session } from '../session';

const inOneHour = (): Session => ({ userId: 'abc', expiresAt: new Date(Date.now() + 3_600_000).toISOString() });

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
    window.localStorage.setItem('pmt.signedIn', '{not json');
    expect(getSession()).toBeNull();
    window.localStorage.setItem('pmt.signedIn', JSON.stringify({ userId: 1 }));
    expect(getSession()).toBeNull();
  });

  it('removes the login token older versions kept in storage', () => {
    window.localStorage.setItem('pmt.session', JSON.stringify({ token: 'old', expiresAt: '2026-12-20T10:00:00Z' }));
    expect(getSession()).toBeNull();
    expect(window.localStorage.getItem('pmt.session')).toBeNull();
  });

  it('logs out on the server, then forgets the session here, even when the server cannot be reached', async () => {
    const send = vi.fn<typeof fetch>(() => Promise.resolve(new Response('{"data":{"logout":true}}')));
    saveSession(inOneHour());
    await endSession(send);
    expect(send).toHaveBeenCalledWith('/graphql', expect.objectContaining({ method: 'POST', body: JSON.stringify({ query: 'mutation Logout { logout }' }) }));
    expect(getSession()).toBeNull();

    saveSession(inOneHour());
    await endSession(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(getSession()).toBeNull();
  });

  it('tells subscribers about saves, clears and changes from other tabs', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    saveSession(inOneHour());
    clearSession();
    window.dispatchEvent(new StorageEvent('storage', { key: 'pmt.signedIn' }));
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
    expect(msUntilExpiry({ userId: 'abc', expiresAt: '2026-12-16T10:01:00Z' }, now)).toBe(60_000);
    expect(msUntilExpiry({ userId: 'abc', expiresAt: '2026-12-16T09:00:00Z' }, now)).toBe(0);
    expect(msUntilExpiry({ userId: 'abc', expiresAt: 'soon' }, now)).toBe(0);
  });
});
