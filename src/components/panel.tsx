import { Card, Flex, HStack, Heading, Stack, Text } from '@chakra-ui/react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * A titled card on the dashboard and the reports: the title with an optional line under it on the left, and on the
 * right a link or button (`action`) or else the section's icon in a round badge.
 */
export function Panel({
  title,
  description,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs">
      <Card.Header paddingBottom="4">
        <HStack justifyContent="space-between" alignItems="flex-start" gap="3">
          <Stack gap="1" minWidth="0">
            <Heading size="md" fontWeight="semibold">
              {title}
            </Heading>
            {description && (
              <Text fontSize="sm" color="fg.muted">
                {description}
              </Text>
            )}
          </Stack>
          {action ??
            (Icon && (
              <Flex
                width="9"
                height="9"
                flexShrink={0}
                alignItems="center"
                justifyContent="center"
                borderRadius="full"
                background="brand.subtle"
                color="brand.solid"
              >
                <Icon size={17} />
              </Flex>
            ))}
        </HStack>
      </Card.Header>
      <Card.Body paddingTop="0">{children}</Card.Body>
    </Card.Root>
  );
}
