'use client';

import { Box, createListCollection, HStack, Input, Portal, Select, Stack, Text, VisuallyHidden } from '@chakra-ui/react';
import { Search } from 'lucide-react';
import { createContext, useContext, useMemo, useState, type KeyboardEvent } from 'react';
import { useT } from '@/lib/i18n/i18n';
import { BOX_STYLE, OPEN_STYLE } from './form/box-style';

/**
 * True inside a dialog. A dialog keeps the rest of the page out of reach, so a dropdown opened in one must open
 * inside it rather than at the end of the page.
 */
export const InsideDialog = createContext(false);

/** From this many choices a dropdown gets a search box at the top of its list. */
export const SEARCH_FROM = 9;

/** Keys the open list itself handles while the search box has focus: moving through the choices, picking, closing. */
const LIST_KEYS = new Set(['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Tab', 'Home', 'End']);

export interface Choice<V extends string> {
  value: V;
  label: string;
  /** A second, smaller line under the label in the open list (the closed box shows the label only); searched too. */
  description?: string;
  /** A colour (#RRGGBB) shown as a dot before the label, in the list and in the closed box. */
  swatch?: string | null;
}

function Swatch({ hex }: { hex: string | null }) {
  return (
    <Box
      aria-hidden
      flexShrink={0}
      width="3.5"
      height="3.5"
      borderRadius="full"
      borderWidth="1px"
      borderStyle={hex ? 'solid' : 'dashed'}
      borderColor="border.emphasized"
      background={hex ?? 'transparent'}
    />
  );
}

/**
 * The one dropdown of the app: a rounded box that opens a list of choices, the chosen one ticked. Works with the
 * keyboard (arrows, Enter, typing the start of a choice). `label` is shown above the box, or only read out when
 * `hideLabel`. A long list (SEARCH_FROM or more), or one marked `searchable` because it grows, has a search box at
 * its top. Inside a dialog the list is placed
 * against the screen, so the dialog's scrolling box does not cut it off.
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
  searchable: alwaysSearchable = false,
  placeholder,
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
  /** Always show the search box, for lists that grow (e.g. the shirts on sale). */
  searchable?: boolean;
  /** Shown in the closed box while `value` is none of the choices. */
  placeholder?: string;
}) {
  const insideDialog = useContext(InsideDialog);
  const t = useT();
  const searchable = alwaysSearchable || options.length >= SEARCH_FROM;
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase();
  const matching = (option: Choice<V>) => `${option.label} ${option.description ?? ''}`.toLowerCase().includes(words);
  const collection = useMemo(() => {
    // The chosen one always stays, so the box keeps showing it while the list is narrowed.
    const shown = words ? options.filter((option) => option.value === value || matching(option)) : options;
    return createListCollection({ items: shown.map((option) => ({ ...option })) });
  }, [options, words, value]);
  const chosen = options.find((option) => option.value === value);
  const nothingMatches = words !== '' && !options.some(matching);
  // Letters go to the search box, not to the list's jump-to-a-choice typing.
  const keepTyping = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!LIST_KEYS.has(event.key)) event.stopPropagation();
  };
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
      // At least as wide as the box, and never so narrow that a choice wraps onto two lines.
      positioning={{ sameWidth: false, gutter: 6, strategy: insideDialog ? 'fixed' : 'absolute' }}
      onOpenChange={(details) => {
        if (!details.open) setQuery('');
      }}
    >
      <Select.HiddenSelect />
      {hideLabel ? <VisuallyHidden>{heading}</VisuallyHidden> : heading}
      <Select.Control>
        {/* The arrow sits over the box's end: keep the text clear of it, cut short with "…" when long. */}
        <Select.Trigger
          {...BOX_STYLE}
          cursor="pointer"
          minHeight={size === 'lg' ? '12' : undefined}
          paddingEnd="10"
          _open={OPEN_STYLE}
        >
          {chosen?.swatch !== undefined ? (
            <HStack gap="2" minWidth="0" flex="1">
              <Swatch hex={chosen.swatch} />
              <Select.ValueText fontWeight="medium" placeholder={placeholder} maxWidth="full" minWidth="0" truncate />
            </HStack>
          ) : (
            <Select.ValueText fontWeight="medium" placeholder={placeholder} maxWidth="full" minWidth="0" truncate />
          )}
        </Select.Trigger>
        <Select.IndicatorGroup>
          <Select.Indicator color="fg.muted" />
        </Select.IndicatorGroup>
      </Select.Control>
      <Portal disabled={insideDialog}>
        <Select.Positioner>
          <Select.Content
            minWidth="max(var(--reference-width), 15rem)"
            maxWidth="calc(100vw - 2rem)"
            borderRadius="lg" padding="1.5" boxShadow="lg" borderWidth="1px" borderColor="border.muted" maxHeight="72">
            {searchable && (
              <Box position="relative" marginBottom="1.5" flexShrink={0}>
                <Box position="absolute" insetStart="2.5" top="50%" transform="translateY(-50%)" color="fg.muted" pointerEvents="none">
                  <Search size={16} />
                </Box>
                <Input
                  size="sm"
                  paddingStart="8"
                  borderRadius="md"
                  aria-label={t('select.search')}
                  placeholder={t('select.search')}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={keepTyping}
                />
              </Box>
            )}
            {collection.items.map((item) => (
              <Select.Item
                key={item.value}
                item={item}
                borderRadius="md"
                paddingY="2"
                cursor="pointer"
                _highlighted={{ background: 'brand.subtle' }}
                _checked={{ fontWeight: 'semibold', color: 'brand.fg' }}
              >
                {item.swatch !== undefined ? (
                  <HStack gap="2" minWidth="0">
                    <Swatch hex={item.swatch} />
                    <Select.ItemText>{item.label}</Select.ItemText>
                  </HStack>
                ) : item.description ? (
                  <Stack gap="0" minWidth="0">
                    <Select.ItemText>{item.label}</Select.ItemText>
                    <Text fontSize="xs" color="fg.muted" fontWeight="normal">
                      {item.description}
                    </Text>
                  </Stack>
                ) : (
                  item.label
                )}
                <Select.ItemIndicator />
              </Select.Item>
            ))}
            {nothingMatches && (
              <Text fontSize="sm" color="fg.muted" paddingX="2" paddingY="2">
                {t('select.noMatch')}
              </Text>
            )}
          </Select.Content>
        </Select.Positioner>
      </Portal>
    </Select.Root>
  );
}
