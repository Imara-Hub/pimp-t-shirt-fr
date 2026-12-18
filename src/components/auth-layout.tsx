import { Box, Flex, Grid, Heading, HStack, Stack, Text } from '@chakra-ui/react';
import { Printer, ShoppingBag, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from './logo';

const HIGHLIGHTS = [
  { icon: ShoppingBag, text: 'Sell shirts at the till, cash or mobile money' },
  { icon: Printer, text: 'Take DTF print orders and track them to pickup' },
  { icon: Wallet, text: 'Count the cash and close the day in minutes' },
];

/**
 * Login and sign-up screens: a blue brand panel on the left (large screens only) and the form on white.
 * On phones the panel is hidden and the logo sits above the form.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Grid minHeight="100dvh" templateColumns={{ base: '1fr', lg: 'minmax(0, 5fr) minmax(0, 6fr)' }}>
      <Flex
        display={{ base: 'none', lg: 'flex' }}
        direction="column"
        justifyContent="space-between"
        gap="10"
        padding="12"
        color="white"
        backgroundColor="brand.700"
        backgroundImage={[
          'radial-gradient(rgba(255, 255, 255, 0.10) 1px, transparent 1px)',
          'linear-gradient(160deg, var(--chakra-colors-brand-600), var(--chakra-colors-brand-900))',
        ].join(', ')}
        backgroundSize="22px 22px, 100% 100%"
      >
        <Logo size="16" />
        <Stack gap="8" maxWidth="md">
          <Heading size="4xl" letterSpacing="tight" lineHeight="1.1">
            Everything the shop does, in one place.
          </Heading>
          <Stack gap="4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <HStack key={text} gap="3">
                <Flex flexShrink={0} boxSize="9" alignItems="center" justifyContent="center" borderRadius="lg" background="whiteAlpha.200">
                  <Icon size={18} />
                </Flex>
                <Text color="whiteAlpha.900">{text}</Text>
              </HStack>
            ))}
          </Stack>
        </Stack>
        <Text fontSize="sm" color="whiteAlpha.700">
          Pimp My T-shirt · Point of sale
        </Text>
      </Flex>
      <Flex direction="column" alignItems="center" justifyContent="center" paddingX="5" paddingY="6" background="bg">
        <Box display={{ base: 'block', lg: 'none' }} marginBottom="5">
          <Logo size="16" />
        </Box>
        {children}
      </Flex>
    </Grid>
  );
}
