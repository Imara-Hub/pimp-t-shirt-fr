'use client';

import { createContext, use, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { startActive } from './idle-lock';
import { clearSession, endSession, getSession, msUntilExpiry, saveSession, subscribe, type Session } from './session';

interface AuthValue {
  session: Session | null;
  /** False until the stored session has been read (it only exists in the browser). */
  ready: boolean;
  signIn: (session: Session) => void;
  /** Logs out on the server (every device) and here. */
  signOut: () => void;
}

/** Longest delay setTimeout accepts; a longer one would fire at once. */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

const AuthContext = createContext<AuthValue | null>(null);

const noSession = () => null;
const logOut = () => void endSession();
/** A login starts a fresh stretch of use, so the screen does not lock at once after a long break. */
const logIn = (session: Session) => {
  startActive();
  saveSession(session);
};
const noSubscription = () => () => {};

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribe, getSession, noSession);
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  // End the session when the token expires, even if the app is left open.
  useEffect(() => {
    if (!session) return;
    const ms = msUntilExpiry(session);
    // Beyond the limit, skip the timer: the backend rejects the token once it expires.
    if (ms > MAX_TIMEOUT_MS) return;
    const timer = setTimeout(clearSession, ms);
    return () => clearTimeout(timer);
  }, [session]);

  const value = useMemo(() => ({ session, ready, signIn: logIn, signOut: logOut }), [session, ready]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
