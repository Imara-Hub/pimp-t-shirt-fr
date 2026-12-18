'use client';

import { Alert, type AlertRootProps } from '@chakra-ui/react';
import { translateServer, useLanguage } from '@/lib/i18n/i18n';

/** A red message box; shows nothing when there is no message. Known server messages show in the chosen language. */
export function ErrorAlert({ message, ...props }: { message: string | null } & Omit<AlertRootProps, 'status'>) {
  const language = useLanguage();
  if (!message) return null;
  return (
    <Alert.Root status="error" {...props}>
      <Alert.Indicator />
      <Alert.Title>{translateServer(language, message)}</Alert.Title>
    </Alert.Root>
  );
}
