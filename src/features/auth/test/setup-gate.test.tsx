import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { SetupStatusDocument } from '../documents';
import { SetupGate } from '../setup-gate';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

function statusMock(needsSetup: boolean): MockLink.MockedResponse {
  return {
    request: { query: SetupStatusDocument },
    result: { data: { setupStatus: { __typename: 'SetupStatus', needsSetup } } },
  };
}

function renderGate(when: 'needs-setup' | 'set-up', mocks: MockLink.MockedResponse[] = [statusMock(true)]) {
  renderWithProviders(
    <SetupGate when={when} redirectTo="/elsewhere">
      <p>page</p>
    </SetupGate>,
    mocks,
  );
}

describe('SetupGate', () => {
  beforeEach(() => replace.mockClear());

  it('shows sign-up while the shop needs setup', async () => {
    renderGate('needs-setup');
    expect(await screen.findByText('page')).toBeDefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it('sends login to sign-up while the shop needs setup', async () => {
    renderGate('set-up');
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/elsewhere'));
    expect(screen.queryByText('page')).toBeNull();
  });

  it('sends sign-up to login once the shop is set up', async () => {
    renderGate('needs-setup', [statusMock(false)]);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/elsewhere'));
  });

  it('shows the page when the server cannot be reached', async () => {
    renderGate('set-up', [{ request: { query: SetupStatusDocument }, error: new Error('Failed to fetch') }]);
    expect(await screen.findByText('page')).toBeDefined();
  });
});
