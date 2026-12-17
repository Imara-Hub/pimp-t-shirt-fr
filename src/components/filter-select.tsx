'use client';

import { NativeSelect } from '@chakra-ui/react';

/** A list filter: "All …" (the empty value) or one of `options`. */
export function FilterSelect<V extends string>({
  label,
  allLabel,
  value,
  options,
  onChange,
  width = { base: 'full', md: '56' },
}: {
  /** Read by screen readers. */
  label: string;
  /** The first choice, meaning no filter, e.g. "All types". */
  allLabel: string;
  value: V | '';
  options: readonly { value: V; label: string }[];
  onChange: (value: V | '') => void;
  width?: { base: string; md: string };
}) {
  return (
    <NativeSelect.Root width={width}>
      <NativeSelect.Field
        aria-label={label}
        background="bg"
        value={value}
        onChange={(event) => onChange(options.find((option) => option.value === event.target.value)?.value ?? '')}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  );
}
