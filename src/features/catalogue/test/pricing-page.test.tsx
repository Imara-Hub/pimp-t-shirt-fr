import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { PricingDocument, SetPrintPriceDocument, UpdateFeesDocument } from '../documents';
import { PricingPage } from '../pricing-page';

const pricingMock: MockLink.MockedResponse = {
  request: { query: PricingDocument },
  result: {
    data: {
      printPrices: [{ __typename: 'PrintPrice', id: 'pp-1', printSize: 'A4', sides: 1, price: 9_000, cost: 3_000 }],
      pricingSettings: { __typename: 'PricingSettings', designFee: 5_000, rushFee: 0 },
    },
  },
  maxUsageCount: 5,
};

describe('PricingPage', () => {
  it('shows set prices, unset slots and the fees', async () => {
    renderWithProviders(<PricingPage />, [pricingMock]);
    const a4 = await screen.findByRole('button', { name: 'Edit A4, 1 side' });
    expect(within(a4).getByText('TZS 9,000')).toBeDefined();
    expect(within(screen.getByRole('button', { name: 'Edit A3, front and back' })).getByText('Not set')).toBeDefined();
    expect(screen.getByText('TZS 5,000')).toBeDefined();
  });

  it('sets the price of an unset slot', async () => {
    const saved = vi.fn(() => ({
      data: { setPrintPrice: { __typename: 'PrintPrice' as const, id: 'pp-2', printSize: 'A3' as const, sides: 2, price: 20_000, cost: 7_000 } },
    }));
    renderWithProviders(<PricingPage />, [
      pricingMock,
      {
        request: { query: SetPrintPriceDocument, variables: { input: { printSize: 'A3', sides: 2, price: 20_000, cost: 7_000 } } },
        result: saved,
      },
    ]);
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Edit A3, front and back' }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Price'), '20000');
    await u.type(within(dialog).getByLabelText('Cost'), '7000');
    await u.click(within(dialog).getByRole('button', { name: 'Save price' }));

    await waitFor(() => expect(saved).toHaveBeenCalled());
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
