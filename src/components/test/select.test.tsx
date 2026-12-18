import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { choose } from '@/test/choose';
import { renderWithProviders } from '@/test/render';
import { AppSelect } from '../select';

const SIZES = [
  { value: 'S', label: 'Small' },
  { value: 'M', label: 'Medium' },
] as const;

function Picker() {
  const [size, setSize] = useState<'S' | 'M'>('S');
  return (
    <>
      <AppSelect label="Size" value={size} options={SIZES} onChange={setSize} />
      <output>{size}</output>
    </>
  );
}

describe('AppSelect', () => {
  it('shows the chosen label and reports a new choice', async () => {
    renderWithProviders(<Picker />);
    expect(screen.getByRole('combobox', { name: 'Size' }).textContent).toContain('Small');
    await choose(userEvent.setup(), 'Size', 'Medium');
    expect(screen.getByRole('status').textContent).toBe('M');
    expect(screen.getByRole('combobox', { name: 'Size' }).textContent).toContain('Medium');
  });
});
