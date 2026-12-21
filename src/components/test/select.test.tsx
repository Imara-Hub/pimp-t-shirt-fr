import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { choose } from '@/test/choose';
import { renderWithProviders } from '@/test/render';
import { AppSelect, SEARCH_FROM } from '../select';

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

  it('puts a search box at the top of a long list, narrowing the choices as you type', async () => {
    const user = userEvent.setup();
    const shirts = Array.from({ length: SEARCH_FROM }, (_, index) => ({ value: `p-${index}`, label: `Shirt ${index}` }));
    shirts.push({ value: 'p-polo', label: 'Navy polo' });
    function LongPicker() {
      const [id, setId] = useState('p-0');
      return (
        <>
          <AppSelect label="Shirt" value={id} options={shirts} onChange={setId} />
          <output>{id}</output>
        </>
      );
    }
    renderWithProviders(<LongPicker />);
    await user.click(screen.getByRole('combobox', { name: 'Shirt' }));
    await user.type(await screen.findByRole('textbox', { name: 'Search…' }), 'polo');
    // The chosen shirt stays listed; everything else that does not match is gone.
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Shirt 0', 'Navy polo']);
    await user.click(screen.getByRole('option', { name: 'Navy polo' }));
    expect(screen.getByRole('status').textContent).toBe('p-polo');

    await user.click(screen.getByRole('combobox', { name: 'Shirt' }));
    await user.type(await screen.findByRole('textbox', { name: 'Search…' }), 'zzz');
    expect(screen.getByText('Nothing matches')).toBeDefined();
  });

  it('keeps a short list without a search box', async () => {
    renderWithProviders(<Picker />);
    await userEvent.setup().click(screen.getByRole('combobox', { name: 'Size' }));
    await screen.findAllByRole('option');
    expect(screen.queryByRole('textbox', { name: 'Search…' })).toBeNull();
  });
});
