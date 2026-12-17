import { Badge, HStack } from '@chakra-ui/react';
import type { PrintStage } from '@/gql/graphql';
import { STAGE_COLOURS, STAGE_LABELS } from './stages';

/** Where a job is, plus Overdue and Rush when they apply. */
export function StageBadges({ stage, overdue, rush }: { stage: PrintStage; overdue: boolean; rush: boolean }) {
  return (
    <HStack gap="1.5" flexWrap="wrap">
      <Badge colorPalette={STAGE_COLOURS[stage]} variant="subtle">
        {STAGE_LABELS[stage]}
      </Badge>
      {overdue && (
        <Badge colorPalette="red" variant="solid">
          Overdue
        </Badge>
      )}
      {rush && (
        <Badge colorPalette="orange" variant="subtle">
          Rush
        </Badge>
      )}
    </HStack>
  );
}
