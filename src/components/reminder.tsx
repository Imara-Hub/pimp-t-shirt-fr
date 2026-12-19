'use client';

import { Alert, Button } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A yellow note above the page with one button: something the person should do soon, never blocking. */
export function Reminder({
  icon,
  title,
  hint,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <Alert.Root status="warning" marginBottom="6" borderRadius="xl" alignItems="center">
      <Alert.Indicator>{icon}</Alert.Indicator>
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{hint}</Alert.Description>
      </Alert.Content>
      <Button size="sm" variant="outline" flexShrink={0} onClick={onAction}>
        {actionLabel}
      </Button>
    </Alert.Root>
  );
}
