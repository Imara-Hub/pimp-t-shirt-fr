/** What the app keeps after login. The token is sent as `Authorization: Bearer <token>`. */
export interface Session {
  token: string;
  /** ISO date-time from the backend; the session ends then. */
  expiresAt: string;
}

const STORAGE_KEY = 'pmt.session';
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
/** Used when the browser blocks storage (site data blocked): the session then lasts until the tab closes. */
let memoryRaw: string | null = null;
let cachedSession: Session | null = null;

function isSession(value: unknown): value is Session {
  return (
    typeof value === 'object' &&
    value !== null &&
    'token' in value &&
    typeof value.token === 'string' &&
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
