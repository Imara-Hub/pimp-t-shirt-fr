import { Box, Flex, HStack, Skeleton, Stack, Text } from '@chakra-ui/react';
import type { ReportQuery } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { useLanguage, useT, type Translate } from '@/lib/i18n/i18n';
import { axisTicks, compactMoney, dayLabel } from './summary';

type Report = ReportQuery['report'];

const PLOT_HEIGHT = 180;

const salesLabel = (t: Translate, count: number) => t(count === 1 ? 'common.saleOne' : 'common.saleMany', { count });

/** Money in for each day, one bar a day; hover or focus a bar for its figures. Today's bar is labelled. */
export function DailyMoneyChart({ days }: { days: Report['days'] | undefined }) {
  const t = useT();
  const language = useLanguage();
  if (!days) return <Skeleton height={`${PLOT_HEIGHT + 28}px`} borderRadius="xl" />;
  const ticks = axisTicks(Math.max(...days.map((day) => day.total)));
  // axisTicks always ends above zero, so the bars never divide by it.
  const top = ticks.at(-1) ?? 1;
  return (
    <Flex gap="3" paddingTop="5" data-testid="daily-money-chart">
      {/* The axis: a few round amounts, quiet so the bars lead. */}
      <Box position="relative" width="12" height={`${PLOT_HEIGHT}px`} flexShrink={0} aria-hidden>
        {ticks.map((tick) => (
          <Text
            key={tick}
            position="absolute"
            right="0"
            bottom={`${(tick / top) * PLOT_HEIGHT}px`}
            transform="translateY(50%)"
            fontSize="2xs"
            color="fg.subtle"
          >
            {compactMoney(tick)}
          </Text>
        ))}
      </Box>
      <Stack flex="1" gap="2" minWidth="0">
        <Box position="relative" height={`${PLOT_HEIGHT}px`}>
          {ticks.map((tick) => (
            <Box
              key={tick}
              position="absolute"
              insetX="0"
              bottom={`${(tick / top) * PLOT_HEIGHT}px`}
              borderTopWidth="1px"
              borderColor={tick === 0 ? 'border.emphasized' : 'border.muted'}
              borderStyle={tick === 0 ? 'solid' : 'dashed'}
              aria-hidden
            />
          ))}
          <Flex position="absolute" inset="0" gap="0.5" alignItems="flex-end">
            {days.map((day, index) => {
              const isToday = index === days.length - 1;
              const height = (day.total / top) * PLOT_HEIGHT;
              const summary = `${dayLabel(day.date, language)}: ${formatMoney(day.total)}, ${salesLabel(t, day.salesCount)}`;
              return (
                <Flex
                  key={day.date}
                  className="group"
                  position="relative"
                  flex="1"
                  height="full"
                  alignItems="flex-end"
                  justifyContent="center"
                  tabIndex={0}
                  aria-label={summary}
                  outline="none"
                  cursor="default"
                  data-testid="day-bar"
                >
                  {isToday && day.total > 0 && (
                    <Text
                      position="absolute"
                      bottom={`${height + 6}px`}
                      fontSize="xs"
                      fontWeight="semibold"
                      color="fg"
                      whiteSpace="nowrap"
                      _groupHover={{ visibility: 'hidden' }}
                      _groupFocusVisible={{ visibility: 'hidden' }}
                    >
                      {compactMoney(day.total)}
                    </Text>
                  )}
                  <Box
                    width="full"
                    maxWidth="10"
                    height={`${Math.max(height, day.total > 0 ? 3 : 0)}px`}
                    borderTopRadius="4px"
                    background={isToday ? 'brand.solid' : 'brand.300'}
                    transition="background 0.15s"
                    _groupHover={{ background: 'brand.500' }}
                    _groupFocusVisible={{ background: 'brand.500' }}
                  />
                  <Stack
                    position="absolute"
                    bottom={`${Math.min(height + 8, PLOT_HEIGHT - 40)}px`}
                    gap="0"
                    paddingX="2.5"
                    paddingY="1.5"
                    borderRadius="lg"
                    background="gray.900"
                    color="white"
                    boxShadow="md"
                    whiteSpace="nowrap"
                    pointerEvents="none"
                    zIndex="1"
                    visibility="hidden"
                    _groupHover={{ visibility: 'visible' }}
                    _groupFocusVisible={{ visibility: 'visible' }}
                    aria-hidden
                  >
                    <Text fontSize="2xs" color="gray.300">
                      {dayLabel(day.date, language)}
                    </Text>
                    <Text fontSize="sm" fontWeight="semibold">
                      {formatMoney(day.total)}
                    </Text>
                    <Text fontSize="2xs" color="gray.300">
                      {salesLabel(t, day.salesCount)}
                    </Text>
                  </Stack>
                </Flex>
              );
            })}
          </Flex>
        </Box>
        <Flex gap="0.5" aria-hidden>
          {days.map((day, index) => (
            <Text
              key={day.date}
              flex="1"
              textAlign="center"
              fontSize="2xs"
              color={index === days.length - 1 ? 'fg' : 'fg.muted'}
              fontWeight={index === days.length - 1 ? 'semibold' : 'normal'}
              truncate
            >
              {index === days.length - 1 ? t('dash.todayBar') : dayLabel(day.date, language).split(' ')[0]}
            </Text>
          ))}
        </Flex>
      </Stack>
    </Flex>
  );
}

/** How the money came in, largest first: one bar a payment method, its length the share of the total. */
export function PaymentMethodBars({ methods }: { methods: Report['byMethod'] | undefined }) {
  const t = useT();
  if (!methods) return <Skeleton height="40" borderRadius="xl" />;
  const rows = methods.filter((row) => row.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  if (rows.length === 0) return <Text color="fg.muted">{t('dash.noMoney')}</Text>;
  return (
    <Stack gap="4" data-testid="payment-method-bars">
      {rows.map((row) => {
        const share = Math.round((row.amount / total) * 100);
        return (
          <Stack key={row.method} gap="1.5">
            <HStack justifyContent="space-between" fontSize="sm">
              <Text fontWeight="medium">{t(`payment.${row.method}`)}</Text>
              <HStack gap="2">
                <Text fontWeight="semibold">{formatMoney(row.amount)}</Text>
                <Text color="fg.muted" width="9" textAlign="end">
                  {share}%
                </Text>
              </HStack>
            </HStack>
            <Box height="2" borderRadius="full" background="bg.muted" overflow="hidden">
              <Box height="full" width={`${(row.amount / total) * 100}%`} borderRadius="full" background="brand.solid" />
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}
