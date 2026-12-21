'use client';

import { useCallback, useEffect, useState } from 'react';

/** After this long with nobody touching the app, the screen locks until the person enters their PIN again. */
export const LOCK_AFTER_MS = 10 * 60_000;

/** How often the app checks whether it has been left alone too long. */
const CHECK_EVERY_MS = 5_000;
/** Activity is written down at most this often, not on every key press. */
const NOTE_EVERY_MS = 10_000;

const ACTIVE_KEY = 'pmt.lastActive';
const LOCKED_KEY = 'pmt.locked';

/**
 * Kept in storage, so a reload or another tab cannot skip the lock: a page opened after the app was left alone is
 * locked at once. Blocked storage keeps the lock for this tab only.
 */
let memory: { lastActive: number | null; locked: boolean } = { lastActive: null, locked: false };

function read(): { lastActive: number | null; locked: boolean } {
  try {
    const active = Number(window.localStorage.getItem(ACTIVE_KEY));
    return { lastActive: active > 0 ? active : null, locked: window.localStorage.getItem(LOCKED_KEY) === '1' };
  } catch {
    return memory;
  }
}

function write(lastActive: number | null, locked: boolean): void {
  memory = { lastActive, locked };
  try {
    if (lastActive === null) window.localStorage.removeItem(ACTIVE_KEY);
    else window.localStorage.setItem(ACTIVE_KEY, String(lastActive));
    if (locked) window.localStorage.setItem(LOCKED_KEY, '1');
    else window.localStorage.removeItem(LOCKED_KEY);
  } catch {
    // Storage is blocked: `memory` keeps it for this tab.
  }
}

/** Whether the screen should be locked now: it was locked, or nobody has used the app for LOCK_AFTER_MS. */
export function shouldLock(now = Date.now()): boolean {
  const { lastActive, locked } = read();
  return locked || (lastActive !== null && now - lastActive > LOCK_AFTER_MS);
}

/** Starts a fresh stretch of use: on login and on unlocking. */
export function startActive(now = Date.now()): void {
  write(now, false);
}

function noteActive(now: number): void {
  const { lastActive, locked } = read();
  if (!locked && (lastActive === null || now - lastActive >= NOTE_EVERY_MS)) write(now, false);
}

function lockNow(): void {
  write(read().lastActive, true);
}

const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/**
 * Locks the screen after LOCK_AFTER_MS without a tap, click or key press, and on `lock()`. While `enabled` is false
 * (nobody logged in) nothing is watched.
 */
export function useIdleLock(enabled: boolean): { locked: boolean; lock: () => void; unlock: () => void } {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const check = () => setLocked(shouldLock());
    const onActivity = () => {
      if (shouldLock()) {
        // Left alone too long: the first touch must not count as use and slip past the lock.
        lockNow();
        setLocked(true);
      } else noteActive(Date.now());
    };
    if (read().lastActive === null) startActive();
    check();
    const timer = window.setInterval(() => {
      if (shouldLock()) lockNow();
      check();
    }, CHECK_EVERY_MS);
    for (const name of ACTIVITY) window.addEventListener(name, onActivity, { passive: true, capture: true });
    // Locked or unlocked in another tab.
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCKED_KEY || event.key === null) check();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearInterval(timer);
      for (const name of ACTIVITY) window.removeEventListener(name, onActivity, { capture: true });
      window.removeEventListener('storage', onStorage);
    };
  }, [enabled]);

  const lock = useCallback(() => {
    lockNow();
    setLocked(true);
  }, []);
  const unlock = useCallback(() => {
    startActive();
    setLocked(false);
  }, []);
  return { locked: enabled && locked, lock, unlock };
}
