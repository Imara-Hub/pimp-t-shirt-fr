import { Box, type BoxProps } from '@chakra-ui/react';

/** One row in a card list: padded, with a line above every row but the first. */
export function ListRow(props: BoxProps) {
  return (
    <Box
      paddingX={{ base: '4', md: '6' }}
      paddingY="4"
      borderTopWidth="1px"
      borderColor="border.muted"
      _first={{ borderTopWidth: '0' }}
      {...props}
    />
  );
}
