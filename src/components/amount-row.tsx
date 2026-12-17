import { Flex, Text } from '@chakra-ui/react';

/** A label on the left and an amount on the right, as on a receipt. */
export function AmountRow({ left, right, strong = false }: { left: string; right: string; strong?: boolean }) {
  return (
    <Flex justifyContent="space-between" gap="4" fontWeight={strong ? 'bold' : 'normal'}>
      <Text>{left}</Text>
      <Text flexShrink={0}>{right}</Text>
    </Flex>
  );
}
