import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PrintJobFieldsFragment, Role } from '@/gql/graphql';
import { meMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';
import { LogSpoilageDocument, MovePrintJobDocument, PrintJobsDocument } from '../documents';
import { ProductionPage } from '../production-page';
import { printJob, stageEvent } from './fixtures';

/** The board's list; it is asked again after every move, so a test can change what it returns with `board.jobs`. */
const board = { jobs: [] as PrintJobFieldsFragment[] };
const jobsMock = (): MockLink.MockedResponse => ({
  request: { query: PrintJobsDocument, variables: { filter: { overdueOnly: null } } },
  result: () => ({ data: { printJobs: board.jobs } }),
  maxUsageCount: Number.POSITIVE_INFINITY,
});

const moveMock = (stage: string, note: string | null, job: PrintJobFieldsFragment) => {
  const result = vi.fn(() => ({ data: { movePrintJob: job } }));
  const mock: MockLink.MockedResponse = {
    request: { query: MovePrintJobDocument, variables: { id: 'po-1', input: { stage, note } } },
    result,
  };
  return { mock, result };
};

function render(role: Role, jobs: PrintJobFieldsFragment[], mocks: MockLink.MockedResponse[] = []) {
  board.jobs = jobs;
  return renderWithProviders(<ProductionPage />, [meMock(role), jobsMock(), ...mocks]);
}

const column = (name: string) => screen.getByRole('region', { name });

describe('ProductionPage', () => {
  it('shows each job in its stage, and moves it on from the card', async () => {
    const printing = printJob({ stage: 'PRINTING', history: [printJob().history[0]!, stageEvent('PRINTING')] });
    const ready = printJob({ id: 'po-2', number: 'P-000002', stage: 'READY', rush: true });
    const { mock, result } = moveMock('PRINTING', null, printing);
    result.mockImplementation(() => {
      board.jobs = [printing, ready];
      return { data: { movePrintJob: printing } };
    });
    render('PRINT_OPERATOR', [printJob(), ready], [mock]);

    const card = await within(await screen.findByRole('region', { name: 'Waiting' })).findByTestId('job-card');
    expect(card.textContent).toContain('Juma Ally');
    expect(card.textContent).toContain('2 M · 1 L');
    expect(card.textContent).toContain('Front A4');
    expect(within(column('Ready')).getByText('Rush')).toBeDefined();
    expect(within(column('Ready')).queryByRole('button', { name: /Start printing|Printed|Passed check/ })).toBeNull();

    await userEvent.setup().click(within(card).getByRole('button', { name: 'Start printing' }));
    await waitFor(() => expect(result).toHaveBeenCalled());
    expect(await within(column('Printing')).findByText('P-000001')).toBeDefined();
    expect(within(column('Waiting')).getByText('Nothing here')).toBeDefined();
  });

  it('sends a failed check back to printing only with a reason', async () => {
    const checking = printJob({ stage: 'QUALITY_CHECK' });
    const { mock, result } = moveMock('PRINTING', 'Faded back', printJob({ stage: 'PRINTING' }));
    render('PRINT_OPERATOR', [checking], [mock]);
    const u = userEvent.setup();

    await u.click(await screen.findByRole('button', { name: 'Open P-000001' }));
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Reprint' }));
    const reprint = await screen.findByRole('dialog', { name: 'Reprint P-000001?' });
    await u.click(within(reprint).getByRole('button', { name: 'Back to printing' }));
    expect(within(reprint).getByText('Say why, in at least 3 characters')).toBeDefined();

    await u.type(within(reprint).getByLabelText('What was wrong'), 'Faded back');
    await u.click(within(reprint).getByRole('button', { name: 'Back to printing' }));
    await waitFor(() => expect(result).toHaveBeenCalled());
    expect(await screen.findByRole('dialog', { name: 'P-000001' })).toBeDefined();
  });

  it('logs a misprint of at most the shirts on the order; the cost shows only to managers', async () => {
    const printing = printJob({ stage: 'PRINTING' });
    const misprint = {
      __typename: 'Misprint' as const,
      size: 'M' as const,
      quantity: 1,
      reason: 'Ink smudged',
      wasteCost: 13_500,
      actorName: 'Baraka Mollel',
      at: '2026-12-17T09:00:00.000Z',
    };
    const logged = vi.fn(() => ({ data: { logSpoilage: { ...printing, misprints: [misprint] } } }));
    render('MANAGER', [printing], [
      {
        request: { query: LogSpoilageDocument, variables: { id: 'po-1', input: { size: 'M', quantity: 1, reason: 'Ink smudged' } } },
        result: logged,
      },
    ]);
    const u = userEvent.setup();

    await u.click(await screen.findByRole('button', { name: 'Open P-000001' }));
    await u.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Misprint' }));
    const form = await screen.findByRole('dialog', { name: 'Misprint on P-000001' });
    const count = within(form).getByLabelText('How many');
    await u.clear(count);
    await u.type(count, '3');
    await u.type(within(form).getByLabelText('What went wrong'), 'Ink smudged');
    await u.click(within(form).getByRole('button', { name: 'Log misprint' }));
    expect(within(form).getByText('The order has only 2 M')).toBeDefined();

    await u.clear(count);
    await u.type(count, '1');
    await u.click(within(form).getByRole('button', { name: 'Log misprint' }));
    await waitFor(() => expect(logged).toHaveBeenCalled());
    const misprints = await screen.findByTestId('job-misprints');
    expect(misprints.textContent).toContain('1 M · Ink smudged · Baraka Mollel · TZS 13,500 lost');
  });
});
