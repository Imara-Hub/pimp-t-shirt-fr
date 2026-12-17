import { Center, Spinner } from '@chakra-ui/react';

export function FullPageSpinner() {
  return (
    <Center minH="100dvh">
      <Spinner size="xl" />
    </Center>
  );
}
