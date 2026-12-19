import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { shopToday } from '@/lib/time';
import { renderWithProviders } from '@/test/render';
import { ReportDocument } from '../documents';
import { ReportsPage } from '../reports-page';
import { report } from './fixtures';

const today = shopToday();


describe('ReportsPage', () => {
  it("shows today's takings, margin, unpaid orders, stock and the cash-up", async () => {
    renderWithProviders(<ReportsPage />, [
      { request: { query: ReportDocument, variables: { input: { from: today, to: today } } }, result: { data: { report } } },
    ]);
    expect((await screen.findByTestId('stat-Money in')).textContent).toContain('TZS 186,000');
    expect(screen.getByTestId('stat-Till sales').textContent).toContain('TZS 30,000');
    expect(screen.getByTestId('stat-Print orders').textContent).toContain('TZS 156,000');
    expect(screen.getByTestId('stat-Drawers').textContent).toContain('Short by TZS 1,000');
    expect(screen.getByTestId('report-methods').textContent).toMatch(/Cash.*TZS 134,000.*M-Pesa.*TZS 52,000/);
    expect(screen.getByTestId('report-margin').textContent).toContain('TZS 77,500');
    expect(screen.getByText('58%')).toBeTruthy();
    expect(screen.getByTestId('report-unpaid').textContent).toContain('P-000002Juma Said20 Dec 2026TZS 52,000');
    expect(screen.getByTestId('report-stock').textContent).toContain('Free to sell9 shirts');
    expect(within(screen.getByTestId('report-shifts')).getByText('Asha Juma')).toBeTruthy();
    // One day needs no day-by-day table.
    expect(screen.queryByTestId('report-days')).toBeNull();
  });

  it('cannot pick a start after the end, nor an end before the start', async () => {
    renderWithProviders(<ReportsPage />, [
      { request: { query: ReportDocument, variables: { input: { from: today, to: today } } }, result: { data: { report } } },
    ]);
    await screen.findByTestId('stat-Money in');
    expect(screen.getByLabelText('From').getAttribute('max')).toBe(today);
    expect(screen.getByLabelText('To').getAttribute('min')).toBe(today);
  });
});
