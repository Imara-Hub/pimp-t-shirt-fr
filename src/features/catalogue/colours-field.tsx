'use client';

import { Box, Button, Field, HStack, IconButton, Input, Stack } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { BOX_STYLE } from '@/components/form/box-style';
import { AppSelect, type Choice } from '@/components/select';
import { colourHex, colourLabel, SHIRT_COLOURS } from '@/lib/colours';
import { useLanguage, useMessage, useT } from '@/lib/i18n/i18n';
import { colourKey, DEFAULT_HEX, MAX_COLOURS, type ColourRow } from '@/lib/validation/catalogue';

/** A round swatch of a picked colour; a dashed ring when none was picked yet. */
export function ColourDot({ hex, size = '4' }: { hex: string | null; size?: string }) {
  return (
    <Box
      aria-hidden
      flexShrink={0}
      width={size}
      height={size}
      borderRadius="full"
      borderWidth="1px"
      borderStyle={hex ? 'solid' : 'dashed'}
      borderColor="border.emphasized"
      background={hex ?? 'transparent'}
    />
  );
}

/** The dropdown's value for "a colour not on the list". */
const OTHER = '__other__';

/** A colour to choose in the dropdown: a listed one, or one a product already has. */
export interface ColourOption {
  name: string;
  hex: string | null;
  /** Added after the name in the list, e.g. "new". */
  note?: string;
}

/** The listed colours as dropdown options. */
export const LISTED_OPTIONS: readonly ColourOption[] = SHIRT_COLOURS.map(({ name, hex }) => ({ name, hex }));

/**
 * One colour: picked from a dropdown (its swatch comes with it), or "Other colour…" to type a name and pick the
 * swatch by hand. A name that is none of the `options` shows as Other, so older colours stay editable.
 */
export function ColourChoice({
  label,
  hideLabel = false,
  value,
  onChange,
  options = LISTED_OPTIONS,
}: {
  label: string;
  hideLabel?: boolean;
  value: ColourRow;
  onChange: (row: ColourRow) => void;
  options?: readonly ColourOption[];
}) {
  const t = useT();
  const language = useLanguage();
  const key = colourKey(value.name);
  const found = key === '' ? undefined : options.find((option) => colourKey(option.name) === key);
  const other = value.other === true || (key !== '' && !found);
  const choices: Choice<string>[] = [
    ...options.map((option) => ({
      value: colourKey(option.name),
      label: option.note ? `${colourLabel(option.name, language)} · ${option.note}` : colourLabel(option.name, language),
      swatch: colourHex(option.name, option.hex),
    })),
    { value: OTHER, label: t('colours.other'), swatch: null },
  ];

  function pick(picked: string) {
    if (picked === OTHER) {
      onChange({ name: other ? value.name : '', hex: other ? value.hex : DEFAULT_HEX, other: true });
      return;
    }
    const option = options.find((o) => colourKey(o.name) === picked);
    if (option) {
      onChange({ name: option.name, hex: colourHex(option.name, option.hex) ?? DEFAULT_HEX, other: false });
    }
  }

  return (
    // Stretched: a field lines its parts up at the start, which would shrink the box to the chosen name.
    <Stack gap="2" flex="1" minWidth="0" width="full" alignSelf="stretch">
      <AppSelect
        label={label}
        hideLabel={hideLabel}
        value={other ? OTHER : found ? colourKey(found.name) : ''}
        options={choices}
        onChange={pick}
        size="lg"
        placeholder={t('colours.choose')}
      />
      {other && (
        <HStack gap="2">
          <Input
            type="color"
            aria-label={t('products.pickColour', { name: value.name || label })}
            value={value.hex}
            onChange={(event) => onChange({ ...value, hex: event.target.value.toUpperCase(), other: true })}
            width="14"
            flexShrink={0}
            padding="1"
            size="lg"
            {...BOX_STYLE}
          />
          <Input
            aria-label={t('colours.otherName')}
            placeholder={t('colours.otherName')}
            value={value.name}
            onChange={(event) => onChange({ ...value, name: event.target.value, other: true })}
            size="lg"
            {...BOX_STYLE}
          />
        </HStack>
      )}
    </Stack>
  );
}

/**
 * The colours of a product, each picked from the list. Colours with stock cannot be removed (the server says so);
 * renaming one only changes how it is spelt, as the same name is the same colour.
 */
export function ColoursField({
  value,
  onChange,
  error,
}: {
  value: readonly ColourRow[];
  onChange: (rows: ColourRow[]) => void;
  error?: string | undefined;
}) {
  const t = useT();
  const translated = useMessage();
  const change = (index: number, row: ColourRow) => onChange(value.map((current, i) => (i === index ? row : current)));

  return (
    <Field.Root invalid={Boolean(error)}>
      <Field.Label fontWeight="semibold">{t('products.colours')}</Field.Label>
      <Stack gap="3" width="full">
        {value.map((row, index) => (
          <HStack key={index} gap="2" alignItems="start">
            {/* Its own field: the row's dropdown is named "Name of colour 1", not by the group heading. */}
            <Field.Root invalid={Boolean(error)} flex="1" minWidth="0">
              <ColourChoice
                label={t('products.colourName', { n: index + 1 })}
                hideLabel
                value={row}
                onChange={(next) => change(index, next)}
              />
            </Field.Root>
            <IconButton
              aria-label={t('products.removeColour', { name: row.name || String(index + 1) })}
              variant="ghost"
              size="lg"
              disabled={value.length <= 1}
              onClick={() => onChange(value.filter((_, i) => i !== index))}
            >
              <Trash2 />
            </IconButton>
          </HStack>
        ))}
        <Button
          alignSelf="start"
          size="sm"
          variant="outline"
          disabled={value.length >= MAX_COLOURS}
          onClick={() => onChange([...value, { name: '', hex: DEFAULT_HEX }])}
        >
          <Plus /> {t('products.addColour')}
        </Button>
      </Stack>
      {!error && <Field.HelperText>{t('products.coloursHelp')}</Field.HelperText>}
      <Field.ErrorText>{error && translated(error)}</Field.ErrorText>
    </Field.Root>
  );
}
