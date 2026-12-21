import { Flex, HStack, Skeleton, Stack, Text } from '@chakra-ui/react';
import type { LucideIcon } from 'lucide-react';

/** The colour of a tile's top edge and icon: blue by default, green for money in, orange for money owed, red for trouble. */
export type Accent = 'brand' | 'green' | 'orange' | 'red' | 'purple' | 'teal';

/**
 * One headline number: its name on the left and its icon in a round badge on the right, the number large under them,
 * a hint at the bottom, and a coloured top edge. A placeholder until `value` arrives.
 */
export function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  accent = 'brand',
}: {
  icon: LucideIcon;
  label: string;
  value: string | undefined | false;
  hint: string;
  accent?: Accent;
}) {
  return (
    <Stack
      colorPalette={accent}
      gap="3"
      padding={{ base: '4', md: '5' }}
      borderRadius="xl"
      background="bg"
      borderWidth="1px"
      borderColor="border.muted"
      borderTopWidth="3px"
      borderTopColor="colorPalette.solid"
      boxShadow="xs"
    >
      <HStack justifyContent="space-between" alignItems="flex-start" gap="3">
        <Text fontSize="sm" fontWeight="medium" color="fg.muted">
          {label}
        </Text>
        <Flex
          width="10"
          height="10"
          flexShrink={0}
          alignItems="center"
          justifyContent="center"
          borderRadius="full"
          background="colorPalette.subtle"
          color="colorPalette.solid"
        >
          <Icon size={18} />
        </Flex>
      </HStack>
      <Stack gap="1">
        {value ? (
          <Text fontSize={{ base: 'xl', md: '3xl' }} fontWeight="bold" letterSpacing="tight" lineHeight="1.1" data-testid={`stat-${label}`}>
            {value}
          </Text>
        ) : (
          <Skeleton height="9" width="28" />
        )}
        <Text fontSize="xs" color="fg.muted">
          {hint}
        </Text>
      </Stack>
    </Stack>
  );
}
