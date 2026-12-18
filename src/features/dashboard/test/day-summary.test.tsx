import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReportDocument } from '@/features/reports/documents';
import { report } from '@/features/reports/test/fixtures';
import { shopToday } from '@/lib/time';
import { renderWithProviders } from '@/test/render';
import { DaySummary } from '../day-summary';

describe('DaySummary', () => {
  it("shows today's money by method, what was sold and what is left on the shelf", async () => {
    const today = shopToday();
    renderWithProviders(<DaySummary />, [
      { request: { query: ReportDocument, variables: { input: { from: today, to: today } } }, result: { data: { report } } },
    ]);

    const summary = (await screen.findByTestId('day-summary')).textContent;
    for (const part of ['TZS 186,000', 'CashTZS 134,000', 'M-PesaTZS 52,000', 'Till sales2', 'Shirts sold6', 'Print orders taken1']) {
      expect(summary).toContain(part);
    }
    expect(summary).toContain('Shirts for sale9');
    expect(summary).toContain('Sizes running low1');
    expect((screen.getByLabelText('Day') as HTMLInputElement).value).toBe(today);
  });
});
