import { describe, expect, it } from 'vitest';
import { installHowFor } from '../install-platform';

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  // iPadOS Safari says it is a Mac; only the touch screen gives it away.
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  macEdge: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  windowsEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  windowsFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  androidFirefox: 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
};

describe('installHowFor', () => {
  it('sends iPhones and iPads (even the ones calling themselves a Mac) to Add to Home Screen', () => {
    expect(installHowFor(UA.iphone, 5)).toBe('ios');
    expect(installHowFor(UA.iphoneChrome, 5)).toBe('ios');
    expect(installHowFor(UA.ipad, 5)).toBe('ios');
  });

  it('sends Safari on a Mac to Add to Dock, but not Chrome or Edge on a Mac', () => {
    expect(installHowFor(UA.macSafari, 0)).toBe('mac-safari');
    expect(installHowFor(UA.macChrome, 0)).toBe('browser-menu');
    expect(installHowFor(UA.macEdge, 0)).toBe('browser-menu');
  });

  it('tells Firefox apart on Android (can install) and on a computer (cannot)', () => {
    expect(installHowFor(UA.androidFirefox, 5)).toBe('android-firefox');
    expect(installHowFor(UA.windowsFirefox, 0)).toBe('desktop-firefox');
  });

  it('sends Chrome and Edge to their own menu when they have not offered to install', () => {
    expect(installHowFor(UA.windowsEdge, 0)).toBe('browser-menu');
    expect(installHowFor(UA.androidChrome, 5)).toBe('browser-menu');
  });
});
