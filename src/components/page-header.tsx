import { Flex, Heading, Stack, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** Page title, a short description, and the page's main action on the right. */
export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <Flex
      direction={{ base: 'column', sm: 'row' }}
      alignItems={{ base: 'stretch', sm: 'flex-end' }}
      justifyContent="space-between"
      gap="4"
      marginBottom="6"
    >
      <Stack gap="1">
        <Heading size={{ base: '2xl', md: '3xl' }} letterSpacing="tight">
          {title}
        </Heading>
        <Text color="fg.muted">{description}</Text>
      </Stack>
      {action}
    </Flex>
  );
}
