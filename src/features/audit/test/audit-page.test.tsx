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

function logMock(after: string | null, items: unknown[], nextCursor: string | null): MockLink.MockedResponse {
  return {
    request: { query: AuditLogDocument, variables: { filter: null, first: 50, after } },
    result: { data: { auditLog: { __typename: 'AuditLogPage', items, nextCursor } } },
  };
}

describe('AuditPage', () => {
  it('shows who changed what, with money and names readable', async () => {
    renderWithProviders(<AuditPage />, [
      namesMock,
      logMock(null, [entry('a-2'), entry('a-1', { action: 'USER_LOCKED', entityType: 'USER', entityId: 'u-2', actorName: 'SYSTEM', changes: [], reason: '5 wrong PINs in a row' })], null),
    ]);
    const rows = await screen.findAllByTestId('audit-row');
    expect(within(rows[0]!).getByText('Changed product')).toBeDefined();
    expect(await within(rows[0]!).findByText('Classic round neck (RN1)')).toBeDefined();
    expect(within(rows[0]!).getByText('TZS 15,000')).toBeDefined();
    expect(within(rows[0]!).getByText('TZS 18,000')).toBeDefined();
    expect(within(rows[1]!).getByText(/^System ·/)).toBeDefined();
    expect(within(rows[1]!).getByText('5 wrong PINs in a row')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('loads the next page under the first', async () => {
    renderWithProviders(<AuditPage />, [namesMock, logMock(null, [entry('a-3')], 'a-3'), logMock('a-3', [entry('a-2')], null)]);
    expect(await screen.findAllByTestId('audit-row')).toHaveLength(1);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Load more' }));

    await waitFor(() => expect(screen.getAllByTestId('audit-row')).toHaveLength(2));
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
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
