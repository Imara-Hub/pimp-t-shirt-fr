import { Table } from '@chakra-ui/react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { ClickableRow, DataTable, FullWidthRow, OpenButton } from '../data-table';

const COLUMNS = [{ label: 'Number' }, { label: 'Total', numeric: true }, { label: '' }];

describe('DataTable', () => {
  it('shows the headings and stretches a full-width row across every column', () => {
    renderWithProviders(
      <DataTable columns={COLUMNS}>
        <FullWidthRow>Nothing yet</FullWidthRow>
      </DataTable>,
    );
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Number', 'Total', '']);
    expect(screen.getByRole('cell', { name: 'Nothing yet' }).getAttribute('colspan')).toBe('3');
  });

  it('shows a full-width row as it is outside a table', () => {
    renderWithProviders(<FullWidthRow>Nothing yet</FullWidthRow>);
    expect(screen.getByText('Nothing yet')).toBeDefined();
    expect(screen.queryByRole('cell')).toBeNull();
  });

  it('opens a row once, by a click anywhere in it or by Enter on its number', async () => {
    const onOpen = vi.fn();
    renderWithProviders(
      <DataTable columns={COLUMNS}>
        <ClickableRow onOpen={onOpen}>
          <Table.Cell>
            <OpenButton label="Open S-000001">S-000001</OpenButton>
          </Table.Cell>
          <Table.Cell>TZS 18,000</Table.Cell>
          <Table.Cell />
        </ClickableRow>
      </DataTable>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByText('TZS 18,000'));
    expect(onOpen).toHaveBeenCalledTimes(1);
    screen.getByRole('button', { name: 'Open S-000001' }).focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(2);
  });
});
