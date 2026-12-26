'use client';

import {
  Box,
  Button,
  Field,
  Flex,
  HStack,
  IconButton,
  Input,
  InputGroup,
  PinInput,
  Text,
  type InputProps,
} from '@chakra-ui/react';
import { useMessage, useT } from '@/lib/i18n/i18n';
import { Eye, EyeOff, LockKeyhole, Phone, UserRound, type LucideIcon } from 'lucide-react';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { formatAmount, moneyDigits } from '@/lib/money';
import { groupPhone, phoneDigits } from '@/lib/phone';
import { PIN_LENGTHS, type PinLength } from '@/lib/validation/auth';
import { AppSelect, type Choice } from '../select';
import { BOX_STYLE } from './box-style';
import { Tip } from '@/components/tip';

const INPUT_PROPS = { size: 'xl', variant: 'outline', ...BOX_STYLE } satisfies InputProps;

/** A fixed start such as +255 or TZS, after an optional icon, inside the box and set off by a thin line. */
function Prefix({ children, icon: Icon }: { children: string; icon?: LucideIcon }) {
  return (
    <HStack gap="3" height="6" fontWeight="semibold" color="fg.muted">
      {Icon && <Icon size={18} aria-hidden />}
      <Text>{children}</Text>
      <Box width="1px" height="full" background="border" />
    </HStack>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
}

function FieldShell({ label, error, helper, children }: { label: string; error?: string | undefined; helper?: string; children: ReactNode }) {
  const translated = useMessage();
  return (
    <Field.Root invalid={Boolean(error)}>
      <Field.Label fontWeight="semibold">{label}</Field.Label>
      {children}
      {helper && !error && <Field.HelperText>{helper}</Field.HelperText>}
      <Field.ErrorText>{error && translated(error)}</Field.ErrorText>
    </Field.Root>
  );
}

export function NameField({ label, value, onChange, error, placeholder }: FieldProps & { placeholder: string }) {
  return (
    <FieldShell label={label} error={error}>
      <InputGroup startElement={<UserRound size={18} />}>
        <Input
          {...INPUT_PROPS}
          name="name"
          autoComplete="name"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </InputGroup>
    </FieldShell>
  );
}

export function TextField({ label, value, onChange, error, placeholder, name }: FieldProps & { placeholder: string; name: string }) {
  return (
    <FieldShell label={label} error={error}>
      <Input
        {...INPUT_PROPS}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldShell>
  );
}

/** Tanzanian phone number, typed after a fixed +255. */
export function PhoneField({
  label,
  value,
  onChange,
  error,
  autoComplete = 'username',
}: Omit<FieldProps, 'label'> & { label?: string; autoComplete?: 'username' | 'off' }) {
  const t = useT();
  return (
    <FieldShell label={label ?? t('field.phone')} error={error}>
      <InputGroup startElement={<Prefix icon={Phone}>+255</Prefix>} startElementProps={{ paddingStart: '4' }}>
        <Input
          {...INPUT_PROPS}
          // `ps`, not paddingStart: it replaces the padding InputGroup sets, making room for the icon and prefix.
          ps="28"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          placeholder="712 345 678"
          // Shown grouped as typed; `value` holds the digits only, so pasting 0712… or +255… works too.
          value={groupPhone(phoneDigits(value))}
          onChange={(event) => onChange(phoneDigits(event.target.value))}
        />
      </InputGroup>
    </FieldShell>
  );
}

/** Whole TZS, typed as digits and shown with thousands separators. `value` holds the digits only. */
export function MoneyField({ label, value, onChange, error, helper }: FieldProps & { helper?: string }) {
  return (
    <FieldShell label={label} error={error} {...(helper ? { helper } : {})}>
      <InputGroup startElement={<Prefix>TZS</Prefix>} startElementProps={{ paddingStart: '4' }}>
        <Input
          {...INPUT_PROPS}
          // `ps`, not paddingStart: it replaces the padding InputGroup sets, making room for the prefix.
          ps="20"
          inputMode="numeric"
          placeholder="0"
          value={value === '' ? '' : formatAmount(Number(value))}
          onChange={(event) => onChange(moneyDigits(event.target.value))}
        />
      </InputGroup>
    </FieldShell>
  );
}

/** A day from a calendar picker; `value` is yyyy-mm-dd. */
export function DateField({ label, value, onChange, error, min, max }: FieldProps & { min?: string; max?: string }) {
  return (
    <FieldShell label={label} error={error}>
      <Input {...INPUT_PROPS} type="date" min={min} max={max} value={value} onChange={(event) => onChange(event.target.value)} />
    </FieldShell>
  );
}

/** A whole number such as a stock level; `value` holds the digits only. */
/** Marks a count box that Enter (the phone keyboard's "Next") leaves for the next one: see `focusNextOnEnter`. */
export const NEXT_ON_ENTER = 'data-next-on-enter';

/**
 * Enter in a box marked NEXT_ON_ENTER moves to the next marked box inside `container`, or after the last one
 * to `last` (e.g. the note); it never submits the form. Put it on the container's onKeyDown.
 */
export function focusNextOnEnter(event: KeyboardEvent<HTMLElement>, last?: () => HTMLElement | null): void {
  const target = event.target as HTMLElement;
  if (event.key !== 'Enter' || !target.hasAttribute(NEXT_ON_ENTER)) return;
  event.preventDefault();
  const boxes = [...event.currentTarget.querySelectorAll<HTMLInputElement>(`input[${NEXT_ON_ENTER}]`)];
  const next = boxes[boxes.indexOf(target as HTMLInputElement) + 1] ?? last?.() ?? null;
  next?.focus();
}

export function CountField({
  label,
  value,
  onChange,
  error,
  helper,
  nextOnEnter = false,
}: FieldProps & { helper?: string; nextOnEnter?: boolean }) {
  return (
    <FieldShell label={label} error={error} {...(helper ? { helper } : {})}>
      <Input
        {...INPUT_PROPS}
        {...(nextOnEnter ? { [NEXT_ON_ENTER]: '', enterKeyHint: 'next' as const } : {})}
        inputMode="numeric"
        placeholder="0"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
      />
    </FieldShell>
  );
}

export function SelectField<V extends string>({
  label,
  value,
  onChange,
  error,
  options,
  searchable = false,
  placeholder,
}: {
  label: string;
  value: V;
  onChange: (value: V) => void;
  error?: string | undefined;
  options: readonly Choice<V>[];
  /** Always show the search box in the open list. */
  searchable?: boolean;
  /** Shown while `value` is none of the options. */
  placeholder?: string;
}) {
  const translated = useMessage();
  // The dropdown names itself with its own label, so the field adds only the error under it.
  return (
    <Field.Root invalid={Boolean(error)}>
      <AppSelect label={label} value={value} options={options} onChange={onChange} size="lg" invalid={Boolean(error)} searchable={searchable} placeholder={placeholder} />
      <Field.ErrorText>{error && translated(error)}</Field.ErrorText>
    </Field.Root>
  );
}

/** A small switch between a few choices, e.g. "4 digits | 6 digits". Works like a group of radio buttons. */
export function SegmentedControl<V extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  /** Names the group for screen readers. */
  label: string;
  value: V;
  /** `title` is shown on hover, e.g. the full name behind a short label. */
  options: readonly { value: V; label: string; title?: string }[];
  onChange: (value: V) => void;
}) {
  return (
    <HStack role="radiogroup" aria-label={label} gap="0.5" padding="0.5" borderRadius="lg" background="bg.muted" width="fit-content">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Button
            key={option.value}
            role="radio"
            aria-checked={selected}
            size="2xs"
            paddingX="2.5"
            borderRadius="md"
            variant="plain"
            background={selected ? 'bg' : 'transparent'}
            boxShadow={selected ? 'xs' : 'none'}
            color={selected ? 'brand.fg' : 'fg.muted'}
            fontWeight={selected ? 'bold' : 'medium'}
            title={option.title}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        );
      })}
    </HStack>
  );
}

/** The 4 / 6 digits switch that sits beside a PIN label. */
export function PinLengthToggle({ value, onChange }: { value: PinLength; onChange: (length: PinLength) => void }) {
  const t = useT();
  const options = PIN_LENGTHS.map((length) => ({ value: length, label: t('field.digits', { count: length }) }));
  return <SegmentedControl label={t('field.pinLength')} value={value} options={options} onChange={onChange} />;
}

/** One white box per PIN digit, masked like a password, with its own eye button to show it. */
export function PinField({
  label,
  value,
  onChange,
  error,
  length,
  action,
}: FieldProps & { length: PinLength; /** Shown beside the label, before the eye button. */ action?: ReactNode }) {
  const [shown, setShown] = useState(false);
  const t = useT();
  const translated = useMessage();
  return (
    <Field.Root invalid={Boolean(error)} gap="2">
      <Flex width="full" alignItems="center" gap="2">
        <Field.Label fontWeight="semibold" marginEnd="auto">
          <LockKeyhole size={15} aria-hidden />
          {label}
        </Field.Label>
        {action}
        <Tip label={t(shown ? 'field.hide' : 'field.show', { label })}>
          <IconButton
            variant="ghost"
            size="xs"
            borderRadius="full"
            color="fg.muted"
            onClick={() => setShown((current) => !current)}
            aria-label={t(shown ? 'field.hide' : 'field.show', { label })}
          >
            {shown ? <EyeOff /> : <Eye />}
          </IconButton>
        </Tip>
      </Flex>
      <PinInput.Root
        key={length}
        width="full"
        variant="outline"
        type="numeric"
        count={length}
        mask={!shown}
        placeholder=""
        value={Array.from({ length }, (_, index) => value[index] ?? '')}
        onValueChange={(details) => onChange(details.valueAsString.replace(/\D/g, ''))}
      >
        <PinInput.Control width="full" gap={{ base: '2', sm: '3' }}>
          {Array.from({ length }, (_, index) => (
            <PinInput.Input
              key={index}
              index={index}
              aria-label={t('field.digit', { label, index: index + 1 })}
              // Start from zero width and share the row: an empty input otherwise asks for ~20 characters.
              flex="1"
              width="0"
              minWidth="0"
              height="12"
              fontSize="xl"
              fontWeight="bold"
              {...BOX_STYLE}
            />
          ))}
        </PinInput.Control>
      </PinInput.Root>
      <Field.ErrorText>{error && translated(error)}</Field.ErrorText>
    </Field.Root>
  );
}
