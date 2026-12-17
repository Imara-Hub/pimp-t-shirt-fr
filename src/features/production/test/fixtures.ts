import type { PrintJobFieldsFragment } from '@/gql/graphql';

const SIZE = (size: 'M' | 'L', quantity: number) => ({ __typename: 'PrintSizeQuantity' as const, size, quantity });
const PLACEMENT = { __typename: 'PrintPlacement' as const, position: 'FRONT' as const, printSize: 'A4' as const };
const TAKEN = {
  __typename: 'PrintStageEvent' as const,
  stage: 'WAITING' as const,
  note: null,
  actorName: 'Asha Juma',
  at: '2026-12-17T07:00:00.000Z',
};

/** Two M and one L for Juma, printed A4 on the front, waiting. */
export function printJob(overrides: Partial<PrintJobFieldsFragment> = {}): PrintJobFieldsFragment & { __typename: 'PrintJob' } {
  return {
    __typename: 'PrintJob',
    id: 'po-1',
    number: 'P-000001',
    customerName: 'Juma Ally',
    productName: 'Classic round neck',
    colour: 'Black',
    sizes: [SIZE('M', 2), SIZE('L', 1)],
    shirtCount: 3,
    placements: [PLACEMENT],
    sheets: 2,
    designUrl: 'https://example.com/design.png',
    notes: null,
    dueDate: '2026-12-24T20:59:00.000Z',
    rush: false,
    stage: 'WAITING',
    overdue: false,
    history: [TAKEN],
    misprints: [],
    ...overrides,
  };
}

export function stageEvent(stage: PrintJobFieldsFragment['stage'], note: string | null = null) {
  return { ...TAKEN, stage, note, actorName: 'Neema Kweka' };
}
