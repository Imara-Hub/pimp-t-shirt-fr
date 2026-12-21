import { Badge } from '@chakra-ui/react';
import { useT } from '@/lib/i18n/i18n';
import { differenceLabel, differencePalette } from './shift';

/** Over or short against what the drawer should hold, coloured to match. */
export function DifferenceBadge({ difference }: { difference: number }) {
  const t = useT();
  return (
    <Badge colorPalette={differencePalette(difference)} variant="subtle">
      {differenceLabel(t, difference)}
    </Badge>
  );
}
