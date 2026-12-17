import { Badge } from '@chakra-ui/react';
import { differenceLabel, differencePalette } from './shift';

/** Over or short against what the drawer should hold, coloured to match. */
export function DifferenceBadge({ difference }: { difference: number }) {
  return (
    <Badge colorPalette={differencePalette(difference)} variant="subtle">
      {differenceLabel(difference)}
    </Badge>
  );
}
