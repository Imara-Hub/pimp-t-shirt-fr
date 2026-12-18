'use client';

import { AppSelect } from './select';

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
    <AppSelect<V | ''>
      label={label}
      hideLabel
      value={value}
      options={[{ value: '', label: allLabel }, ...options]}
      onChange={onChange}
      width={width}
    />
  );
}
