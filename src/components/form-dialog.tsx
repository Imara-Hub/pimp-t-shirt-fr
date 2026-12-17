'use client';

import { Button, CloseButton, Dialog, Portal, Stack, Text } from '@chakra-ui/react';
import type { FormEvent, ReactNode } from 'react';
import { ErrorAlert } from './error-alert';

interface FormDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  submitLabel: string;
  loading: boolean;
  formError: string | null;
  onSubmit: () => void;
  /** Red submit button, for actions like deactivating. */
  danger?: boolean;
  children?: ReactNode;
}

/** A centred dialog holding one form, with Cancel and a submit button. */
export function FormDialog({
  open,
  onClose,
  title,
  description,
  submitLabel,
  loading,
  formError,
  onSubmit,
  danger = false,
  children,
}: FormDialogProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose();
      }}
      placement="center"
      motionPreset="slide-in-bottom"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner padding="4">
          <Dialog.Content borderRadius="3xl" maxHeight="calc(100dvh - 2rem)" overflowY="auto">
            <form onSubmit={handleSubmit} noValidate>
              <Dialog.Header flexDirection="column" alignItems="flex-start" gap="1">
                <Dialog.Title fontSize="xl">{title}</Dialog.Title>
                {description && <Text color="fg.muted">{description}</Text>}
              </Dialog.Header>
              <Dialog.Body>
                <Stack gap="5">
                  <ErrorAlert message={formError} />
                  {children}
                </Stack>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant="outline" onClick={onClose} disabled={loading}>
                  Cancel
                </Button>
                <Button type="submit" loading={loading} colorPalette={danger ? 'red' : 'brand'} fontWeight="bold">
                  {submitLabel}
                </Button>
              </Dialog.Footer>
            </form>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
