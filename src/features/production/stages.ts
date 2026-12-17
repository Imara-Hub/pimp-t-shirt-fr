import type { PrintStage } from '@/gql/graphql';

export const PRINT_STAGES = ['WAITING', 'PRINTING', 'QUALITY_CHECK', 'READY'] as const satisfies readonly PrintStage[];

export const STAGE_LABELS: Record<PrintStage, string> = {
  WAITING: 'Waiting',
  PRINTING: 'Printing',
  QUALITY_CHECK: 'Quality check',
  READY: 'Ready',
};

export const STAGE_COLOURS: Record<PrintStage, string> = {
  WAITING: 'gray',
  PRINTING: 'blue',
  QUALITY_CHECK: 'purple',
  READY: 'green',
};

/** The button that moves a job on from each stage; none once it is ready. */
export const NEXT_MOVE: Record<PrintStage, { stage: PrintStage; label: string } | null> = {
  WAITING: { stage: 'PRINTING', label: 'Start printing' },
  PRINTING: { stage: 'QUALITY_CHECK', label: 'Printed' },
  QUALITY_CHECK: { stage: 'READY', label: 'Passed check' },
  READY: null,
};

/** Misprints happen on the press or are found in the check. */
export function canLogMisprint(stage: PrintStage): boolean {
  return stage === 'PRINTING' || stage === 'QUALITY_CHECK';
}

/** "2 M · 1 L". */
export function sizesLabel(sizes: readonly { size: string; quantity: number }[]): string {
  return sizes.map((line) => `${line.quantity} ${line.size}`).join(' · ');
}
