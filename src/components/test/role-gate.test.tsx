import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { meMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';
import { RoleGate } from '../role-gate';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

describe('RoleGate', () => {
  beforeEach(() => replace.mockClear());

  it('shows the page to an allowed role', async () => {
    renderWithProviders(<RoleGate path="/staff"><p>staff page</p></RoleGate>, [meMock('OWNER')]);
    expect(await screen.findByText('staff page')).toBeDefined();
    expect(replace).not.toHaveBeenCalled();
  });

  it('sends any other role home without showing the page', async () => {
    renderWithProviders(<RoleGate path="/staff"><p>staff page</p></RoleGate>, [meMock('MANAGER')]);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(screen.queryByText('staff page')).toBeNull();
  });
});
