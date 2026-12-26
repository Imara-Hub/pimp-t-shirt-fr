import { describe, expect, it } from 'vitest';
import { accessToken, siteAccess } from '../site-lock';

const KEY = 'k'.repeat(40);
const production = { accessKey: KEY, production: true };

describe('siteAccess', () => {
  it('refuses a browser with no key and no cookie', async () => {
    expect(await siteAccess({ key: null, cookie: undefined }, production)).toEqual({ kind: 'notFound' });
  });

  it('unlocks with the right key and gives the cookie value, never the key', async () => {
    const access = await siteAccess({ key: KEY, cookie: undefined }, production);
    expect(access).toEqual({ kind: 'unlock', token: await accessToken(KEY) });
    expect(JSON.stringify(access)).not.toContain(KEY);
  });

  it('refuses a wrong or empty key', async () => {
    expect(await siteAccess({ key: 'x'.repeat(40), cookie: undefined }, production)).toEqual({ kind: 'notFound' });
    expect(await siteAccess({ key: '', cookie: undefined }, production)).toEqual({ kind: 'notFound' });
  });

  it('lets in a browser holding the cookie of the current key', async () => {
    const cookie = await accessToken(KEY);
    expect(await siteAccess({ key: null, cookie }, production)).toEqual({ kind: 'allowed' });
  });

  it('keeps an unlocked browser in when a wrong key is tried', async () => {
    const cookie = await accessToken(KEY);
    expect(await siteAccess({ key: 'wrong', cookie }, production)).toEqual({ kind: 'allowed' });
  });

  it('locks every device out when the key changes', async () => {
    const oldCookie = await accessToken('o'.repeat(40));
    expect(await siteAccess({ key: null, cookie: oldCookie }, production)).toEqual({ kind: 'notFound' });
  });

  it('refuses a made-up cookie', async () => {
    expect(await siteAccess({ key: null, cookie: 'abc' }, production)).toEqual({ kind: 'notFound' });
  });

  it('stays locked in production when no key is set', async () => {
    expect(await siteAccess({ key: null, cookie: undefined }, { accessKey: undefined, production: true })).toEqual({ kind: 'notFound' });
    expect(await siteAccess({ key: '', cookie: undefined }, { accessKey: '', production: true })).toEqual({ kind: 'notFound' });
  });

  it('is open in development when no key is set', async () => {
    expect(await siteAccess({ key: null, cookie: undefined }, { accessKey: undefined, production: false })).toEqual({ kind: 'open' });
  });

  it('stays locked with a key that is too short, even when the same short key is given', async () => {
    const short = { accessKey: 'short-key', production: true };
    expect(await siteAccess({ key: 'short-key', cookie: undefined }, short)).toEqual({ kind: 'notFound' });
  });
});
