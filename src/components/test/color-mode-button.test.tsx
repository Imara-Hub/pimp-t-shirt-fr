import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { COLOR_MODE_KEY } from '@/lib/color-mode-key';
import { renderWithProviders } from '@/test/render';
import { ColorModeButton } from '../color-mode-button';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  document.cookie = `${COLOR_MODE_KEY}=; path=/; max-age=0`;
});

describe('ColorModeButton', () => {
  it('switches to dark and back, and remembers the choice on this device', async () => {
    renderWithProviders(<ColorModeButton />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Dark mode' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.cookie).toContain(`${COLOR_MODE_KEY}=dark`);

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Light mode' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.cookie).toContain(`${COLOR_MODE_KEY}=light`);
  });
});
