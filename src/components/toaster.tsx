'use client';

import { createToaster, Portal, Spinner, Stack, Toast, Toaster as ChakraToaster } from '@chakra-ui/react';
import { plusSafe } from '@/lib/safe-area';

/** Short notes in the corner after something is saved ("Product saved"); they go away on their own. */
export const toaster = createToaster({
  placement: 'bottom-end',
  pauseOnPageIdle: true,
  max: 3,
  // Clear of the home bar and a notch at the side.
  offsets: {
    top: plusSafe('1rem', 'top'),
    right: plusSafe('1rem', 'right'),
    bottom: plusSafe('1rem', 'bottom'),
    left: plusSafe('1rem', 'left'),
  },
});

/** Shows a short green note that an action worked. */
export function notifySaved(title: string, description?: string): void {
  toaster.create({ type: 'success', title, description, duration: 3500, closable: true });
}

export function Toaster() {
  return (
    <Portal>
      <ChakraToaster toaster={toaster} insetInline={{ mdDown: '4' }}>
        {(toast) => (
          <Toast.Root width={{ md: 'sm' }} borderRadius="xl" data-testid="toast">
            {toast.type === 'loading' ? <Spinner size="sm" color="blue.solid" /> : <Toast.Indicator />}
            <Stack gap="1" flex="1" maxWidth="100%">
              {toast.title && <Toast.Title>{toast.title}</Toast.Title>}
              {toast.description && <Toast.Description>{toast.description}</Toast.Description>}
            </Stack>
            {toast.action && <Toast.ActionTrigger>{toast.action.label}</Toast.ActionTrigger>}
            {toast.closable && <Toast.CloseTrigger />}
          </Toast.Root>
        )}
      </ChakraToaster>
    </Portal>
  );
}
