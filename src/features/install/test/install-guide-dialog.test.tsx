import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { InstallGuideDialog } from '../install-guide-dialog';

const steps = () => within(screen.getByTestId('install-steps'));

describe('InstallGuideDialog', () => {
  it('shows iPhone and iPad users the Share, Add to Home Screen steps in order', () => {
    renderWithProviders(<InstallGuideDialog how="ios" onClose={vi.fn()} />);
    expect(screen.getByText('Install Pimp POS')).toBeDefined();
    const items = steps().getAllByRole('listitem').map((item) => item.textContent);
    expect(items).toHaveLength(4);
    expect(items[1]).toContain('Share');
    expect(items[2]).toContain('Add to Home Screen');
  });

  it('shows Mac Safari users File, Add to Dock', () => {
    renderWithProviders(<InstallGuideDialog how="mac-safari" onClose={vi.fn()} />);
    expect(steps().getByText(/Add to Dock/)).toBeDefined();
  });

  it('tells desktop Firefox users to use another browser, with this address to copy', () => {
    renderWithProviders(<InstallGuideDialog how="desktop-firefox" onClose={vi.fn()} />);
    expect(steps().getByText(/Firefox cannot install apps on a computer/)).toBeDefined();
    expect(steps().getByText(window.location.origin)).toBeDefined();
  });

  it('closes with Got it', async () => {
    const onClose = vi.fn();
    renderWithProviders(<InstallGuideDialog how="browser-menu" onClose={onClose} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Got it' }));
    expect(onClose).toHaveBeenCalled();
  });
});
