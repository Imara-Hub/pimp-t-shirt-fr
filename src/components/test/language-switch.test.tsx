import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { setLanguage, useT } from '@/lib/i18n/i18n';
import { renderWithProviders } from '@/test/render';
import { LanguageSwitch } from '../language-switch';

function Probe() {
  const t = useT();
  return <p data-testid="probe">{t('nav.sell')}</p>;
}

describe('LanguageSwitch', () => {
  afterEach(() => setLanguage('en'));

  it('switches every text to Swahili and remembers the choice on this device', async () => {
    renderWithProviders(
      <>
        <LanguageSwitch />
        <Probe />
      </>,
    );
    expect(screen.getByTestId('probe').textContent).toBe('Sell');
    await userEvent.setup().click(screen.getByRole('radio', { name: 'SW' }));
    expect(screen.getByTestId('probe').textContent).toBe('Uza');
    expect(window.localStorage.getItem('pmt.lang')).toBe('sw');
    expect(document.documentElement.lang).toBe('sw');
  });
});
