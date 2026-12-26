/**
 * The app is hidden behind an access link: every page answers 404 until the browser has opened
 * `/?key=<POS_ACCESS_KEY>` once. The key is server-only (never in the browser bundle). The link sets an
 * httpOnly cookie holding an HMAC of the key (never the key) and sends the browser on without the key in
 * the address. This only keeps the app out of sight: the backend's login and role checks are the real
 * protection.
 */

/** Remembers, per browser, that the access link was opened. */
export const ACCESS_COOKIE = 'pos_access';

/** The query parameter of the access link. */
export const ACCESS_KEY_PARAM = 'key';

/** How long a browser (or the installed app) stays unlocked: 180 days. */
export const ACCESS_MAX_AGE = 60 * 60 * 24 * 180;

/** A key shorter than this is refused (the app stays locked): it could be guessed. */
export const ACCESS_KEY_MIN_LENGTH = 32;

/**
 * The cookie value for a key: HMAC-SHA256 of a fixed label with the key, base64url. A new key makes every
 * old cookie worthless, so changing POS_ACCESS_KEY locks every device out.
 */
export async function accessToken(key: string): Promise<string> {
  const enc = new TextEncoder();
  const hmacKey = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', hmacKey, enc.encode('pimp-pos-access-v1'));
  let bin = '';
  for (const b of new Uint8Array(mac)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Compares in time that does not depend on where the texts differ. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type SiteAccess =
  /** No lock: development without a key. */
  | { kind: 'open' }
  /** No key, a wrong key, or no usable key configured in production: 404, as if there were no app. */
  | { kind: 'notFound' }
  /** The access link with the right key: remember this browser, then drop the key from the address. */
  | { kind: 'unlock'; token: string }
  /** A browser that opened the access link before. */
  | { kind: 'allowed' };

/**
 * What the proxy does with a request. Kept free of Next.js types so it can be tested on its own.
 * Without a key the app is open only outside production (local `yarn dev`); in production it stays locked,
 * so a forgotten setting never shows the app to everyone.
 */
export async function siteAccess(
  request: { key: string | null; cookie: string | undefined },
  config: { accessKey: string | undefined; production: boolean },
): Promise<SiteAccess> {
  const accessKey = config.accessKey ?? '';
  if (accessKey === '') return config.production ? { kind: 'notFound' } : { kind: 'open' };
  if (accessKey.length < ACCESS_KEY_MIN_LENGTH) return { kind: 'notFound' };
  const expected = await accessToken(accessKey);
  if (request.key !== null) {
    // An empty key cannot be an HMAC key (Web Crypto throws): refuse it like any wrong key.
    if (request.key !== '' && sameText(await accessToken(request.key), expected)) return { kind: 'unlock', token: expected };
    // A wrong key does not lock out a browser that is already unlocked.
  }
  return request.cookie !== undefined && sameText(request.cookie, expected) ? { kind: 'allowed' } : { kind: 'notFound' };
}
