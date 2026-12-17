'use client';

import { Switch, type SwitchRootProps } from '@chakra-ui/react';

/** An on/off switch with its label beside it, e.g. "Overdue only". */
export function LabeledSwitch({
  label,
  checked,
  onChange,
  ...rest
}: { label: string; checked: boolean; onChange: (checked: boolean) => void } & Omit<
  SwitchRootProps,
  'checked' | 'onCheckedChange' | 'onChange'
>) {
  return (
    <Switch.Root checked={checked} onCheckedChange={(details) => onChange(details.checked)} {...rest}>
      <Switch.HiddenInput />
      <Switch.Control />
      <Switch.Label whiteSpace="nowrap">{label}</Switch.Label>
    </Switch.Root>
  );
}
