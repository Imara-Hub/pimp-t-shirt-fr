import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { PricingDocument, UpdateFeesDocument } from '../documents';
import { PricingPage } from '../pricing-page';

const pricingMock: MockLink.MockedResponse = {
  request: { query: PricingDocument },
  result: {
    data: {
      pricingSettings: { __typename: 'PricingSettings', designFee: 5_000, rushFee: 0 },
    },
  },
  maxUsageCount: 5,
};

describe('PricingPage', () => {
  it('shows the fixed DTF sheet price and the fees', async () => {
    renderWithProviders(<PricingPage />, [pricingMock]);
    expect(await screen.findByText('TZS 5,000')).toBeDefined();
    const sheet = screen.getByTestId('dtf-sheet-price');
    expect(within(sheet).getByText('Per sheet of 57 × 100 cm')).toBeDefined();
    expect(within(sheet).getByText('TZS 15,000')).toBeDefined();
  });

  it('edits the fees', async () => {
    const saved = vi.fn(() => ({ data: { updatePricingSettings: { __typename: 'PricingSettings' as const, designFee: 5_000, rushFee: 10_000 } } }));
    renderWithProviders(<PricingPage />, [
      pricingMock,
      { request: { query: UpdateFeesDocument, variables: { input: { designFee: 5_000, rushFee: 10_000 } } }, result: saved },
    ]);
    const u = userEvent.setup();
    await screen.findByText('TZS 5,000');
    await u.click(screen.getByRole('button', { name: 'Edit fees' }));
    const dialog = await screen.findByRole('dialog');
    const rush = within(dialog).getByLabelText('Rush fee');
    await u.clear(rush);
    await u.type(rush, '10000');
    await u.click(within(dialog).getByRole('button', { name: 'Save fees' }));

    await waitFor(() => expect(saved).toHaveBeenCalled());
  });
});
