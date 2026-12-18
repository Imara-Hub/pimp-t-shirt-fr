import { Box, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { Logo } from './logo';

/**
 * Login and sign-up screens: a black panel with the logo large on a blue glow (large screens only) and the form on
 * white. On phones the panel is hidden and the logo sits above the form.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Grid minHeight="100dvh" templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
      <Flex
        display={{ base: 'none', lg: 'flex' }}
        direction="column"
        alignItems="center"
        justifyContent="center"
        gap="10"
        padding="12"
        color="white"
        backgroundColor="#05070d"
        backgroundImage={[
          'radial-gradient(26rem 26rem at 50% 42%, rgba(37, 99, 235, 0.55), transparent 70%)',
          'radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
        ].join(', ')}
        backgroundSize="100% 100%, 22px 22px"
      >
        <Logo
          size={{ lg: '56', xl: '64' }}
          borderRadius="4xl"
          borderWidth="0"
          boxShadow="0 0 0 6px rgba(255, 255, 255, 0.08), 0 30px 80px -10px rgba(37, 99, 235, 0.7)"
        />
        <Stack gap="2" textAlign="center" alignItems="center">
          <Heading size="4xl" fontWeight="black" letterSpacing="tight">
            Plain tees. Bold prints.
          </Heading>
          <Text color="whiteAlpha.700">Point of sale for the shop and the print room</Text>
        </Stack>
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
