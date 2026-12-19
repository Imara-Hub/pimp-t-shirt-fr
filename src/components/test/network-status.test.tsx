import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { NetworkStatus } from '../network-status';

afterEach(() => vi.restoreAllMocks());

function goOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
  });
}

describe('NetworkStatus', () => {
  it('shows a bar while there is no internet, and hides it when the internet is back', () => {
    renderWithProviders(<NetworkStatus />);
    expect(screen.queryByTestId('offline-banner')).toBeNull();
    goOnline(false);
    expect(screen.getByTestId('offline-banner').textContent).toContain('No internet');
    goOnline(true);
    expect(screen.queryByTestId('offline-banner')).toBeNull();
  });
});
