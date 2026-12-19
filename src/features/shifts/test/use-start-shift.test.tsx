import { useQuery } from '@apollo/client/react';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openShift } from '@/features/sales/test/fixtures';
import type { Role } from '@/gql/graphql';
import { renderWithProviders } from '@/test/render';
import { MyShiftDocument, StartShiftDocument } from '../documents';
import { useStartShift } from '../use-start-shift';

/** Starts the shift as the app shell does, and shows today's shift from the cache once it is there. */
function Probe({ role }: { role: Role }) {
  useStartShift(role);
  const { data } = useQuery(MyShiftDocument, { fetchPolicy: 'cache-only' });
  return <p data-testid="shift">{data?.myShift?.id ?? 'none'}</p>;
}

describe('useStartShift', () => {
  it("opens the Cashier's shift for today when the app opens", async () => {
    renderWithProviders(<Probe role="CASHIER" />, [
      { request: { query: StartShiftDocument }, result: { data: { startShift: openShift({ id: 'today' }) } }, maxUsageCount: 2 },
    ]);
    expect(await screen.findByText('today')).toBeDefined();
  });

  it('starts nothing for the Owner, who has no shift', async () => {
    // No startShift mock: a request would fail the test with an unmatched-mock error in the cache.
    renderWithProviders(<Probe role="OWNER" />, []);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByTestId('shift').textContent).toBe('none');
  });
});
