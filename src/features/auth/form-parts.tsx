'use client';

import { Box, Button, Flex, Heading, Stack, Text } from '@chakra-ui/react';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

interface AuthCardProps {
  /** Small label above the title, like the print on a tag. */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Room for two fields side by side. */
  wide?: boolean;
  /** Shown on a tear-off strip under the form. */
  footer?: ReactNode;
  children: ReactNode;
}

/** The form, drawn as a white hang tag: a cord, a punched h/** Where the tear-off strip starts, measured from the bottom: the strip is always this tall. */
const STRIP_HEIGHT = '44px';
/** Centre of the punched hole, measured from the top. */
const HOLE_Y = '19px';

/**
 * The form, drawn as a frosted-glass hang tag: a cord, a punched hole and a tear-off strip.
 * The hole and the edge notches are cut out with a mask, so the page shows through them.
 */
export function AuthCard({ eyebrow, title, subtitle, wide = false, footer, children }: AuthCardProps) {
  const cutouts = [`radial-gradient(circle at 50% ${HOLE_Y}, transparent 7px, #000 7.5px)`];
  if (footer) {
    for (const side of ['0', '100%']) {
      cutouts.push(`radial-gradient(circle at ${side} calc(100% - ${STRIP_HEIGHT}), transparent 12px, #000 12.5px)`);
    }
  }
  return (
    <Box position="relative" width="full" maxWidth={wide ? '2xl' : 'md'} marginTop={{ base: '4', sm: '8' }}>
      {/* The cord the tag hangs from; it ends in the hole. */}
      <Box
        aria-hidden
        position="absolute"
        bottom={`calc(100% - ${HOLE_Y})`}
        left="50%"
        width="2px"
        height={{ base: '10', sm: '12' }}
        transform="translateX(-50%)"
        background="linear-gradient(to bottom, transparent, rgba(15, 23, 42, 0.35))"
      />
      {/* The shadow sits on this wrapper: a mask would clip it off the tag itself. */}
      <Box
        position="relative"
        borderRadius="3xl"
        boxShadow="0 24px 60px -20px rgba(37, 99, 235, 0.35), 0 2px 8px rgba(15, 23, 42, 0.06)"
      >
        <Box
          borderRadius="3xl"
          overflow="hidden"
          background="rgba(255, 255, 255, 0.58)"
          backdropFilter="blur(24px) saturate(180%)"
          boxShadow="inset 0 0 0 1px rgba(255, 255, 255, 0.8)"
          css={{ maskImage: cutouts.join(', '), maskComposite: 'intersect' }}
        >
          {/* The metal eyelet around the hole. */}
          <Box
            aria-hidden
            width="5"
            height="5"
            marginX="auto"
            marginTop="9px"
            borderRadius="full"
            borderWidth="3px"
            borderColor="brand.200"
          />
          <Stack gap="5" paddingX={{ base: '5', sm: '8' }} paddingTop="2" paddingBottom={{ base: '5', sm: '7' }}>
            <Stack gap="1" textAlign="center" alignItems="center">
              <Text
                fontSize="xs"
                fontWeight="bold"
                letterSpacing="0.2em"
                textTransform="uppercase"
                color="brand.fg"
                // On very short screens the label goes, so the whole form still fits without scrolling.
                css={{ '@media (max-height: 700px)': { display: 'none' } }}
              >
                {eyebrow}
              </Text>
              <Heading size="2xl" letterSpacing="tight">
                {title}
              </Heading>
              <Text color="fg.muted" fontSize="sm">
                {subtitle}
              </Text>
            </Stack>
            {children}
          </Stack>
          {footer && (
            <Flex
              height={STRIP_HEIGHT}
              alignItems="center"
              justifyContent="center"
              paddingX="6"
              borderTopWidth="2px"
              borderStyle="dashed"
              borderColor="rgba(15, 23, 42, 0.12)"
              background="rgba(255, 255, 255, 0.45)"
            >
              <Text fontSize="sm" color="fg.muted" truncate>
                {footer}
              </Text>
            </Flex>
          )}
        </Box>
      </Box>
    </Box>
  );
}

export function SubmitButton({
  loading,
  loadingText,
  children,
}: {
  loading: boolean;
  loadingText: string;
  children: ReactNode;
}) {
  return (
    <Button type="submit" size="xl" marginTop="1" fontWeight="bold" loading={loading} loadingText={loadingText}>
      {children}
      <ArrowRight />
    </Button>
  );
}
