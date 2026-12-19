'use client';

import { Portal, Tooltip } from '@chakra-ui/react';
import { useContext, type ReactElement } from 'react';
import { InsideDialog } from './select';

/** A short hint shown when the pointer rests on (or the keyboard reaches) an icon-only button. */
export function Tip({ label, children }: { label: string; children: ReactElement }) {
  const insideDialog = useContext(InsideDialog);
  return (
    <Tooltip.Root openDelay={300} closeDelay={50} positioning={{ placement: 'bottom' }}>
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
