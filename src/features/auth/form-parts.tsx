'use client';

import { Button, Heading, Stack, Text } from '@chakra-ui/react';
import { ArrowRight } from 'lucide-react';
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

/** The heading, the form and an optional note, on the white side of the auth screen. */
export function AuthCard({ eyebrow, title, subtitle, wide = false, footer, children }: AuthCardProps) {
  return (
    <Stack gap="6" width="full" maxWidth={wide ? '2xl' : 'sm'}>
      <Stack gap="1">
        <Text fontSize="xs" fontWeight="bold" letterSpacing="0.15em" textTransform="uppercase" color="brand.fg">
          {eyebrow}
        </Text>
        <Heading size="3xl" letterSpacing="tight">
          {title}
        </Heading>
        <Text color="fg.muted">{subtitle}</Text>
      </Stack>
      {children}
      {footer && (
        <Text fontSize="sm" color="fg.muted" textAlign="center" paddingTop="4" borderTopWidth="1px" borderColor="border.muted">
          {footer}
        </Text>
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
