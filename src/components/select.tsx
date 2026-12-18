'use client';

import { createListCollection, Portal, Select, VisuallyHidden } from '@chakra-ui/react';
import { createContext, useContext, useMemo } from 'react';

/**
 * True inside a dialog. A dialog keeps the rest of the page out of reach, so a dropdown opened in one must open
 * inside it rather than at the end of the page.
 */
export const InsideDialog = createContext(false);

export interface Choice<V extends string> {
  value: V;
  label: string;
}

/**
 * The one dropdown of the app: a rounded box that opens a list of choices, the chosen one ticked. Works with the
 * keyboard (arrows, Enter, typing the start of a choice). `label` is shown above the box, or only read out when
 * `hideLabel`.
 */
export function AppSelect<V extends string>({
  label,
  hideLabel = false,
  value,
  options,
  onChange,
  size = 'md',
  width,
  invalid = false,
  disabled = false,
}: {
  label: string;
  hideLabel?: boolean;
  value: V;
  options: readonly Choice<V>[];
  onChange: (value: V) => void;
  size?: 'sm' | 'md' | 'lg';
  width?: string | Record<string, string>;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const insideDialog = useContext(InsideDialog);
  const collection = useMemo(() => createListCollection({ items: options.map((option) => ({ ...option })) }), [options]);
  const heading = (
    <Select.Label fontWeight="semibold" fontSize={size === 'lg' ? 'md' : 'sm'}>
      {label}
    </Select.Label>
  );
  return (
    <Select.Root
      collection={collection}
      value={[value]}
      onValueChange={(details) => {
        const picked = options.find((option) => option.value === details.value[0]);
        if (picked) onChange(picked.value);
      }}
      size={size}
      width={width}
      invalid={invalid}
      disabled={disabled}
      positioning={{ sameWidth: true, gutter: 6 }}
    >
      <Select.HiddenSelect />
      {hideLabel ? <VisuallyHidden>{heading}</VisuallyHidden> : heading}
      <Select.Control>
        <Select.Trigger
          background="bg"
          borderWidth="1.5px"
          borderColor="border"
          borderRadius="xl"
          cursor="pointer"
          minHeight={size === 'lg' ? '12' : undefined}
          _hover={{ borderColor: 'border.emphasized' }}
          _open={{ borderColor: 'brand.solid', boxShadow: '0 0 0 3px var(--chakra-colors-brand-muted)' }}
          _focusVisible={{ borderColor: 'brand.solid', outline: 'none', boxShadow: '0 0 0 3px var(--chakra-colors-brand-muted)' }}
        >
          <Select.ValueText fontWeight="medium" />
        </Select.Trigger>
        <Select.IndicatorGroup>
          <Select.Indicator color="fg.muted" />
        </Select.IndicatorGroup>
      </Select.Control>
      <Portal disabled={insideDialog}>
        <Select.Positioner>
          <Select.Content borderRadius="xl" padding="1.5" boxShadow="lg" borderWidth="1px" borderColor="border.muted" maxHeight="72">
            {collection.items.map((item) => (
              <Select.Item
                key={item.value}
                item={item}
                borderRadius="lg"
                paddingY="2"
                cursor="pointer"
                _highlighted={{ background: 'brand.subtle' }}
                _checked={{ fontWeight: 'semibold', color: 'brand.fg' }}
              >
                {item.label}
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Positioner>
      </Portal>
    </Select.Root>
  );
}
