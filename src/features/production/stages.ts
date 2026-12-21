import type { PrintStage } from '@/gql/graphql';

export const PRINT_STAGES = ['WAITING', 'PRINTING', 'QUALITY_CHECK', 'READY'] as const satisfies readonly PrintStage[];

export const STAGE_COLOURS: Record<PrintStage, string> = {
  WAITING: 'gray',
  PRINTING: 'blue',
  QUALITY_CHECK: 'purple',
  READY: 'green',
};

/** Where the button moves a job on to from each stage (its label is `move.<stage>`); none once it is ready. */
export const NEXT_STAGE = {
  WAITING: 'PRINTING',
  PRINTING: 'QUALITY_CHECK',
  QUALITY_CHECK: 'READY',
  READY: null,
} as const satisfies Record<PrintStage, PrintStage | null>;

/** Misprints happen on the press or are found in the check. */
export function canLogMisprint(stage: PrintStage): boolean {
  return stage === 'PRINTING' || stage === 'QUALITY_CHECK';
}

/** "2 M · 1 L". */
export function sizesLabel(sizes: readonly { size: string; quantity: number }[]): string {
  return sizes.map((line) => `${line.quantity} ${line.size}`).join(' · ');
}
