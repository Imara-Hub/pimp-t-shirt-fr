import type { MockLink } from '@apollo/client/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { translatorFor } from '@/lib/i18n/i18n';
import { renderWithProviders } from '@/test/render';
import { AuditPage } from '../audit-page';
import { AuditLogDocument, AuditNamesDocument } from '../documents';
import { formatTime } from '@/lib/time';
import { displayValue } from '../labels';

function entry(id: string, overrides: Record<string, unknown> = {}) {
  return {
    __typename: 'AuditLogEntry' as const,
    id,
    actorName: 'Neema Mushi',
    action: 'PRODUCT_UPDATED',
    entityType: 'PRODUCT',
    entityId: 'p-1',
    changes: [{ __typename: 'AuditChange' as const, field: 'price', from: '15000', to: '18000' }],
    reason: null,
    createdAt: '2026-12-16T18:15:00.000Z',
    ...overrides,
  };
}

const namesMock: MockLink.MockedResponse = {
  request: { query: AuditNamesDocument },
  result: {
    data: {
      users: [{ __typename: 'User', id: 'u-2', name: 'Asha Juma' }],
      products: [{ __typename: 'Product', id: 'p-1', name: 'Classic round neck', code: 'RN1' }],
    },
  },
};

function logMock(offset: number, items: unknown[], total: number): MockLink.MockedResponse {
  return {
    request: { query: AuditLogDocument, variables: { filter: null, first: 25, offset } },
    result: { data: { auditLog: { __typename: 'AuditLogPage', items, total } } },
  };
}

describe('AuditPage', () => {
  it('shows who changed what, with money and names readable', async () => {
    renderWithProviders(<AuditPage />, [
      namesMock,
      logMock(0, [entry('a-2'), entry('a-1', { action: 'USER_LOCKED', entityType: 'USER', entityId: 'u-2', actorName: 'SYSTEM', changes: [], reason: '5 wrong PINs in a row' })], 2),
    ]);
    const rows = await screen.findAllByTestId('audit-row');
    expect(within(rows[0]!).getByText('Changed product')).toBeDefined();
    expect(await within(rows[0]!).findByText('Classic round neck (RN1)')).toBeDefined();
    expect(within(rows[0]!).getByText('TZS 15,000')).toBeDefined();
    expect(within(rows[0]!).getByText('TZS 18,000')).toBeDefined();
    expect(within(rows[1]!).getByText('System')).toBeDefined();
    expect(within(rows[1]!).getByText('5 wrong PINs in a row')).toBeDefined();
    // Everything fits on one page: the count, but no page buttons.
    expect(screen.getByTestId('paging').textContent).toContain('1–2 of 2');
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  });

  it('moves between pages, saying which rows are shown out of how many', async () => {
    const firstPage = Array.from({ length: 25 }, (_, i) => entry(`a-${30 - i}`));
    renderWithProviders(<AuditPage />, [namesMock, logMock(0, firstPage, 30), logMock(25, [entry('a-5')], 30)]);
    expect(await screen.findAllByTestId('audit-row')).toHaveLength(25);
    expect(screen.getByTestId('paging').textContent).toContain('1–25 of 30');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Page 2' }));

    await waitFor(() => expect(screen.getAllByTestId('audit-row')).toHaveLength(1));
    expect(screen.getByTestId('paging').textContent).toContain('26–30 of 30');
  });
});

const t = translatorFor('en');

describe('audit labels', () => {
  it('reads stored values the way people do', () => {
    expect(displayValue(t, 'price', '15000')).toBe('TZS 15,000');
    expect(displayValue(t, 'role', 'PRINT_OPERATOR')).toBe('Print operator');
    expect(displayValue(t, 'type', 'V_NECK')).toBe('V-neck');
    expect(displayValue(t, 'active', 'false')).toBe('No');
    expect(displayValue(t, 'name', null)).toBe('—');
  });

  it('shows times in Tanzania time', () => {
    expect(formatTime('2026-12-16T18:15:00.000Z')).toBe('16 Dec 2026, 21:15');
  });
});
