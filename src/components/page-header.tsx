import { Flex, Heading, Stack, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** Page title in bold with a short description under it, and the page's main action at the top right. */
export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <Flex
      direction={{ base: 'column', sm: 'row' }}
      alignItems={{ base: 'stretch', sm: 'flex-start' }}
      justifyContent="space-between"
      gap="4"
      marginBottom="6"
    >
      <Stack gap="1.5">
        <Heading size={{ base: '2xl', md: '3xl' }} fontWeight="bold" letterSpacing="tight">
          {title}
        </Heading>
        <Text color="fg.muted">{description}</Text>
      </Stack>
      {action}
    </Flex>
  );
}
