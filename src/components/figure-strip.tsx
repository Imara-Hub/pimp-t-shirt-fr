import { Box, Grid, Skeleton, Stack, Text, type GridProps } from '@chakra-ui/react';
import type { ReactNode } from 'react';

export interface StripFigure {
  key: string;
  label: string;
  /** Undefined while loading. */
  value: ReactNode | undefined;
  testId?: string;
}

/**
 * A slim rounded bar of small figures, each a short uppercase label over a bold value, with thin lines between them.
 * It wraps onto more lines on narrow screens, the lines still falling between the figures.
 */
export function FigureStrip({
  figures,
  templateColumns,
  testId,
  ...boxProps
}: {
  figures: readonly StripFigure[];
  templateColumns: GridProps['templateColumns'];
  testId?: string;
} & Omit<GridProps, 'templateColumns' | 'children'>) {
  return (
    <Box borderWidth="1px" borderColor="border.muted" borderRadius="xl" background="bg" boxShadow="xs" overflow="hidden" data-testid={testId} {...boxProps}>
      {/* Each figure draws its right and bottom line; the outer ones fall just outside and are clipped. */}
      <Grid templateColumns={templateColumns} marginEnd="-1px" marginBottom="-1px">
        {figures.map((figure) => (
          <Stack
            key={figure.key}
            gap="0.5"
            paddingX="4"
            paddingY="2.5"
            minWidth="0"
            borderEndWidth="1px"
            borderBottomWidth="1px"
            borderColor="border.muted"
            data-testid={figure.testId}
          >
            <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" textTransform="uppercase" letterSpacing="0.04em" lineHeight="short">
              {figure.label}
            </Text>
            {figure.value === undefined ? <Skeleton height="5" width="20" /> : <Box fontWeight="bold">{figure.value}</Box>}
          </Stack>
        ))}
      </Grid>
    </Box>
  );
}
