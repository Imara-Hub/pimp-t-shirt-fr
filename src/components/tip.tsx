'use client';

import { Portal, Tooltip } from '@chakra-ui/react';
import { useContext, type ReactElement } from 'react';
import { InsideDialog } from './select';

/**
 * A short hint shown when the pointer rests on (or the keyboard reaches) an icon-only button. When the button also
 * opens a popover or menu, give both the same `triggerId`: each one finds its button by id, and with two ids the
 * popover takes a click on its own button for a click outside, so it never stays open.
 */
export function Tip({ label, triggerId, children }: { label: string; triggerId?: string; children: ReactElement }) {
  const insideDialog = useContext(InsideDialog);
  return (
    <Tooltip.Root openDelay={300} closeDelay={50} positioning={{ placement: 'bottom' }} ids={triggerId ? { trigger: triggerId } : undefined}>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Portal disabled={insideDialog}>
        <Tooltip.Positioner>
          <Tooltip.Content borderRadius="md" fontSize="xs" paddingX="2" paddingY="1">
            {label}
          </Tooltip.Content>
        </Tooltip.Positioner>
      </Portal>
    </Tooltip.Root>
  );
}
