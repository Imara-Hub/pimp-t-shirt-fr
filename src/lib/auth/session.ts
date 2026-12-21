/**
 * What the app remembers about a login: who and until when. The login itself is an HttpOnly cookie the browser sends
 * with every request; no script, this app's included, can read it, so nothing secret is stored here.
 */
export interface Session {
  userId: string;
  /** ISO date-time from the backend; the session ends then. */
  expiresAt: string;
}

const STORAGE_KEY = 'pmt.signedIn';
/** Where older versions kept the login token itself; removed on first read. */
const OLD_STORAGE_KEY = 'pmt.session';
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
/** Used when the browser blocks storage (site data blocked): the session then lasts until the tab closes. */
let memoryRaw: string | null = null;
let cachedSession: Session | null = null;

function isSession(value: unknown): value is Session {
  return (
    typeof value === 'object' &&
    value !== null &&
    'userId' in value &&
    typeof value.userId === 'string' &&
    'expiresAt' in value &&
    typeof value.expiresAt === 'string'
  );
}

function parse(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return isSession(value) ? value : null;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  try {
    window.localStorage.removeItem(OLD_STORAGE_KEY);
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryRaw;
  }
}

function writeRaw(raw: string | null): void {
  memoryRaw = raw;
  try {
    if (raw === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Storage is blocked: memoryRaw keeps the session for this tab.
  }
}

/** Milliseconds until the session ends: 0 if it has ended or its expiry cannot be read. */
export function msUntilExpiry(session: Session, now = Date.now()): number {
  const expiresAt = Date.parse(session.expiresAt);
  return Number.isNaN(expiresAt) ? 0 : Math.max(0, expiresAt - now);
}

/**
 * The stored session, or null. Returns the same object until the stored value changes,
 * as `useSyncExternalStore` requires. An expired session is still returned: the caller ends it.
 */
export function getSession(): Session | null {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSession = parse(raw);
  }
  return cachedSession;
}

/** Calls `listener` when the session is saved or cleared, in this tab or another one. */
export function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function notify(): void {
  for (const listener of listeners) listener();
}

export function saveSession(session: Session): void {
  writeRaw(JSON.stringify(session));
  notify();
}

export function clearSession(): void {
  writeRaw(null);
  notify();
}

/**
 * Logs out: the server ends the login on every device and clears its cookie, and the app forgets it. The app forgets
 * it even when the server cannot be reached; the cookie then simply runs out with the login.
 */
export async function endSession(send: typeof fetch = fetch): Promise<void> {
  try {
    await send('/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'mutation Logout { logout }' }),
    });
  } catch {
    // Offline: forgotten here all the same.
  }
  clearSession();
}
