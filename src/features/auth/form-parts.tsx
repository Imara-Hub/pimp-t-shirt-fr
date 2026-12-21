'use client';

import { Button, HStack, Heading, Stack, Text } from '@chakra-ui/react';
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
  children?: ReactNode;
}

/** The heading, the form and an optional note, straight on the white half of the screen. */
export function AuthCard({ eyebrow, title, subtitle, wide = false, footer, children }: AuthCardProps) {
  return (
    <Stack gap="7" width="full" maxWidth={wide ? '2xl' : 'md'}>
      <Stack gap="2" alignItems="flex-start">
        <Text fontSize="sm" fontWeight="semibold" color="brand.fg" letterSpacing="0.06em" textTransform="uppercase">
          {eyebrow}
        </Text>
        <Heading size={{ base: '3xl', sm: '4xl' }} fontWeight="bold" letterSpacing="tight">
          {title}
        </Heading>
        <Text color="fg.muted">{subtitle}</Text>
      </Stack>
      {children}
      {footer && (
        <HStack gap="2" justifyContent="center" color="fg.muted" fontSize="sm">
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
  children?: ReactNode;
}) {
  return (
    <Button type="submit" size="xl" width="full" marginTop="2" fontWeight="semibold" loading={loading} loadingText={loadingText}>
      {children}
      <ArrowRight />
    </Button>
  );
}
