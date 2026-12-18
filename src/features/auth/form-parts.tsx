'use client';

import { Badge, Button, HStack, Heading, Stack, Text } from '@chakra-ui/react';
import { ArrowRight, KeyRound } from 'lucide-react';
import type { ReactNode } from 'react';

interface AuthCardProps {
  /** Small label above the title. */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Room for two fields side by side. */
  wide?: boolean;
  /** A quiet note under the form. */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * The heading, the form and an optional note. On larger screens they sit on a raised white card; on phones the card
 * flattens into the page so the form fits without scrolling.
 */
export function AuthCard({ eyebrow, title, subtitle, wide = false, footer, children }: AuthCardProps) {
  return (
    <Stack
      gap="6"
      width="full"
      maxWidth={wide ? '2xl' : 'md'}
      padding={{ base: '0', sm: '10' }}
      borderRadius="3xl"
      background={{ base: 'transparent', sm: 'bg' }}
      borderWidth={{ base: '0', sm: '1px' }}
      borderColor="border.muted"
      boxShadow={{ base: 'none', sm: '0 24px 60px -24px rgba(15, 23, 42, 0.25)' }}
    >
      <Stack gap="2" alignItems="flex-start">
        <Badge size="lg" variant="subtle" borderRadius="full" paddingX="3" fontWeight="bold" letterSpacing="0.08em" textTransform="uppercase">
          {eyebrow}
        </Badge>
        <Heading size={{ base: '3xl', sm: '4xl' }} fontWeight="black" letterSpacing="tight">
          {title}
        </Heading>
        <Text color="fg.muted">{subtitle}</Text>
      </Stack>
      {children}
      {footer && (
        <HStack gap="2" justifyContent="center" padding="3" borderRadius="xl" background="bg.muted" color="fg.muted" fontSize="sm">
          <KeyRound size={16} aria-hidden />
          <Text>{footer}</Text>
        </HStack>
      )}
    </Stack>
  );
}

export function SubmitButton({
  loading,
  loadingText,
  children,
}: {
  loading: boolean;
  loadingText: string;
  children: ReactNode;
}) {
  return (
    <Button type="submit" size="xl" marginTop="1" fontWeight="bold" loading={loading} loadingText={loadingText}>
      {children}
      <ArrowRight />
    </Button>
  );
}
