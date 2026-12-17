import { Alert, type AlertRootProps } from '@chakra-ui/react';

/** A red message box; shows nothing when there is no message. */
export function ErrorAlert({ message, ...props }: { message: string | null } & Omit<AlertRootProps, 'status'>) {
  if (!message) return null;
  return (
    <Alert.Root status="error" {...props}>
      <Alert.Indicator />
      <Alert.Title>{message}</Alert.Title>
    </Alert.Root>
  );
}
