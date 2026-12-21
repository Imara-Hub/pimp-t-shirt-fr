import { Badge, HStack } from '@chakra-ui/react';
import type { PrintStage } from '@/gql/graphql';
import { useT } from '@/lib/i18n/i18n';
import { STAGE_COLOURS } from './stages';

/** Where a job is, plus Overdue and Rush when they apply. */
export function StageBadges({ stage, overdue, rush }: { stage: PrintStage; overdue: boolean; rush: boolean }) {
  const t = useT();
  return (
    <HStack gap="1.5" flexWrap="wrap">
      <Badge colorPalette={STAGE_COLOURS[stage]} variant="subtle">
        {t(`stage.${stage}`)}
      </Badge>
      {overdue && (
        <Badge colorPalette="red" variant="solid">
          {t('production.overdue')}
        </Badge>
      )}
      {rush && (
        <Badge colorPalette="orange" variant="subtle">
          {t('production.rush')}
        </Badge>
      )}
    </HStack>
  );
}
