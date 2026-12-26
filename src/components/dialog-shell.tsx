'use client';

import { CloseButton, Dialog, Portal, Stack, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { safe, safePadding } from '@/lib/safe-area';
import { InsideDialog } from './select';

/** The frame every dialog shares: centred, rounded, scrolls when tall, with a close button. Always open while shown. */
export function DialogShell({
  onClose,
  children,
  size = 'md',
}: {
  onClose: () => void;
  children: ReactNode;
  /** `lg` for a form with a table, e.g. a delivery of several colours. */
  size?: 'md' | 'lg' | 'xl';
}) {
  return (
    <Dialog.Root
      size={size}
      open
      onOpenChange={(details) => {
        if (!details.open) onClose();
      }}
      placement="center"
      motionPreset="slide-in-bottom"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner {...safePadding('1rem', '1rem')}>
          <Dialog.Content
            borderRadius="2xl"
            maxHeight={`calc(100dvh - 2rem - ${safe('top')} - ${safe('bottom')})`}
            overflowY="auto"
          >
            <InsideDialog.Provider value>{children}</InsideDialog.Provider>
            <Dialog.CloseTrigger asChild>
              <CloseButton size="sm" />
            </Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

/** The title and optional line under it. */
export function DialogHeading({ title, description }: { title: string; description?: string | undefined }) {
  return (
    <Dialog.Header flexDirection="column" alignItems="flex-start" gap="1">
      <Dialog.Title fontSize="xl">{title}</Dialog.Title>
      {description && <Text color="fg.muted">{description}</Text>}
    </Dialog.Header>
  );
}

/** A dialog that shows something, with its own buttons in the footer. */
export function ViewDialog({
  title,
  description,
  footer,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  footer: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <DialogShell onClose={onClose}>
      <DialogHeading title={title} description={description} />
      <Dialog.Body>
        <Stack gap="5">{children}</Stack>
      </Dialog.Body>
      <Dialog.Footer>{footer}</Dialog.Footer>
    </DialogShell>
  );
}
