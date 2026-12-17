'use client';

import { Input, InputGroup, type InputGroupProps } from '@chakra-ui/react';
import { Search } from 'lucide-react';

interface SearchBoxProps extends Omit<InputGroupProps, 'children' | 'onChange'> {
  /** Read by screen readers, e.g. "Search customers". */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

/** The search box above a list. Pair it with useDebouncedValue so the list reloads once typing stops. */
export function SearchBox({ label, placeholder, value, onChange, ...groupProps }: SearchBoxProps) {
  return (
    <InputGroup startElement={<Search size={18} />} {...groupProps}>
      <Input
        variant="subtle"
        background="bg"
        placeholder={placeholder}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  );
}
