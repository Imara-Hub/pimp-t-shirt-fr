'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Flex, IconButton, Popover, Portal, Stack, Text } from '@chakra-ui/react';
import { ArrowRight, Bell } from 'lucide-react';
import NextLink from 'next/link';
import { useId, useState } from 'react';
import { LowStockDocument } from '@/features/stock/documents';
import { stockLevel, variantLabel } from '@/features/stock/stock';
import { useT } from '@/lib/i18n/i18n';
import { Tip } from './tip';

const SHOWN = 8;

/** The bell in the top bar: a count of sizes and colours at or below their low-stock level, listed when opened. */
export function LowStockBell() {
  const [open, setOpen] = useState(false);
  const triggerId = useId();
  const t = useT();
  // Checked again every minute, so a sale elsewhere in the shop shows up without a reload.
  const { data } = useQuery(LowStockDocument, { fetchPolicy: 'cache-and-network', pollInterval: 60_000 });
  const variants = data?.lowStock ?? [];
  const count = variants.length;

  return (
    <Popover.Root
      ids={{ trigger: triggerId }}
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      positioning={{ placement: 'bottom-end' }}
      lazyMount
      unmountOnExit
    >
      <Tip label={count === 0 ? t('bell.nothingLow') : t('bell.someLow', { count })} triggerId={triggerId}>
        <Popover.Trigger asChild>
          <IconButton
            variant="ghost"
            borderRadius="full"
            position="relative"
            aria-label={count === 0 ? t('bell.nothingLow') : t('bell.someLow', { count })}
            data-testid="low-stock-bell"
          >
            <Bell />
            {count > 0 && (
              <Flex
                position="absolute"
                top="1"
                right="1"
                minWidth="4.5"
                height="4.5"
                paddingX="1"
                alignItems="center"
                justifyContent="center"
                borderRadius="full"
                background="red.500"
                color="white"
                fontSize="2xs"
                fontWeight="bold"
                boxShadow="0 0 0 2px var(--chakra-colors-bg)"
                data-testid="low-stock-count"
              >
                {count > 99 ? '99+' : count}
              </Flex>
            )}
          </IconButton>
        </Popover.Trigger>
      </Tip>
      <Portal>
        <Popover.Positioner>
          <Popover.Content width="80" borderRadius="xl">
            <Popover.Body padding="4">
              <Stack gap="3">
                <Flex justifyContent="space-between" alignItems="center">
                  <Text fontWeight="semibold">{t('bell.title')}</Text>
                  {count > 0 && (
                    <Badge size="sm" colorPalette="red" variant="subtle">
                      {count}
                    </Badge>
                  )}
                </Flex>
                {count === 0 ? (
                  <Text fontSize="sm" color="fg.muted">
                    {t('bell.allFine')}
                  </Text>
                ) : (
                  <Stack gap="2">
                    {variants.slice(0, SHOWN).map((variant) => (
                      <Flex key={variant.id} justifyContent="space-between" alignItems="center" gap="3" data-testid="low-stock-row">
                        <Text fontSize="sm" truncate>
                          {variantLabel(variant)}
                        </Text>
                        <Badge size="sm" variant="subtle" flexShrink={0} colorPalette={stockLevel(variant) === 'out' ? 'red' : 'orange'}>
                          {stockLevel(variant) === 'out' ? t('bell.out') : t('bell.left', { count: variant.available })}
                        </Badge>
                      </Flex>
                    ))}
                    {count > SHOWN && (
                      <Text fontSize="xs" color="fg.muted">
                        {t('bell.more', { count: count - SHOWN })}
                      </Text>
                    )}
                  </Stack>
                )}
                <Box borderTopWidth="1px" borderColor="border.muted" paddingTop="3">
                  <NextLink href="/stock" onClick={() => setOpen(false)}>
                    <Flex alignItems="center" gap="1" fontSize="sm" fontWeight="medium" color="brand.fg">
                      {t('bell.stockLink')} <ArrowRight size={14} />
                    </Flex>
                  </NextLink>
                </Box>
              </Stack>
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}
