import { Box, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { useT } from '@/lib/i18n/i18n';
import { LanguageSwitch } from './language-switch';
import { Logo } from './logo';
import { plusSafe, safePadding } from '@/lib/safe-area';

/**
 * Login and sign-up screens: on large screens a deep blue panel with the logo, the shop's name and what the app is
 * for, and the form on white beside it, with the language switch in the corner. On phones the panel is hidden and
 * the logo sits above the form.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  const t = useT();
  return (
    <Grid minHeight="100dvh" templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
      <Flex
        display={{ base: 'none', lg: 'flex' }}
        position="relative"
        overflow="hidden"
        alignItems="center"
        justifyContent="center"
        padding="12"
        color="white"
        backgroundColor="#0b1f5c"
        backgroundImage={[
          'radial-gradient(38rem 30rem at 20% 10%, rgba(96, 165, 250, 0.45), transparent 70%)',
          'radial-gradient(30rem 26rem at 90% 95%, rgba(37, 99, 235, 0.6), transparent 70%)',
          'linear-gradient(135deg, #0b1f5c 0%, #1e40af 55%, #2563eb 100%)',
        ].join(', ')}
      >
        {/* Fine diagonal lines, like fabric, over the glow. */}
        <Box
          position="absolute"
          inset="0"
          opacity="0.12"
          backgroundImage="repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.5) 0 1px, transparent 1px 14px)"
        />
        <Stack position="relative" alignItems="center" gap="5" textAlign="center" maxWidth="md">
          <Logo size="32" borderRadius="3xl" borderWidth="0" boxShadow="0 24px 60px -12px rgba(0, 0, 0, 0.45)" />
          <Stack gap="1">
            <Heading size="4xl" fontWeight="black" letterSpacing="tight">
              PIMP MY T-SHIRT
            </Heading>
            <Text fontSize="xl" opacity="0.9">
              {t('shell.tagline')}
            </Text>
          </Stack>
          <Text fontSize="sm" opacity="0.75">
            {t('auth.brandLine')}
          </Text>
        </Stack>
      </Flex>
      <Flex
        position="relative"
        direction="column"
        alignItems="center"
        justifyContent="center"
        {...safePadding('2.5rem', '1.5rem')}
        background="bg"
      >
        <Box position="absolute" top={plusSafe('1rem', 'top')} right={plusSafe('1rem', 'right')}>
          <LanguageSwitch />
        </Box>
        <Box display={{ base: 'block', lg: 'none' }} marginBottom="6">
          <Logo size="16" />
        </Box>
        {children}
      </Flex>
    </Grid>
  );
}
