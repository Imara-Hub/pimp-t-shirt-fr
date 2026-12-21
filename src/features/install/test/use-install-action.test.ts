import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useInstallAction } from '../use-install-action';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';

/** jsdom has no matchMedia: answers "installed" or not for the display-mode query. */
function displayMode(installed: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: installed, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useInstallAction', () => {
  it('offers nothing once the app runs installed', () => {
    displayMode(true);
    expect(renderHook(() => useInstallAction()).result.current.install).toBeUndefined();
  });

  it("opens this device's steps when the browser has no install dialog (an iPhone)", () => {
    displayMode(false);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
    const { result } = renderHook(() => useInstallAction());
    act(() => result.current.install?.());
    expect(result.current.guide).toBe('ios');
    act(() => result.current.closeGuide());
    expect(result.current.guide).toBeNull();
  });

  it("uses the browser's own install dialog when it offered one", async () => {
    displayMode(false);
    const prompt = vi.fn(() => Promise.resolve());
    const offer = Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    const { result } = renderHook(() => useInstallAction());
    act(() => {
      window.dispatchEvent(offer);
    });
    await act(async () => result.current.install?.());
    expect(prompt).toHaveBeenCalled();
    expect(result.current.guide).toBeNull();
  });
});
