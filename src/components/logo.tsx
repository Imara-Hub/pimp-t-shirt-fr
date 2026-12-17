import { Box, HStack, Text, type BoxProps } from '@chakra-ui/react';
import { useId } from 'react';

/** Placeholder logo: a t-shirt on a blue tile. Replace the SVG with the real logo later. */
export function LogoMark({ size = '10', ...props }: { size?: BoxProps['width'] } & BoxProps) {
  // Each logo needs its own gradient id: a shared id breaks when the first copy is hidden.
  const gradientId = useId();
  return (
    <Box width={size} height={size} flexShrink={0} {...props}>
      <svg viewBox="0 0 48 48" width="100%" height="100%" role="img" aria-label="Pimp My T-shirt logo">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="12" fill={`url(#${gradientId})`} />
        <path
          d="M18 11l-8 4.5 3 7 3.5-1.6V37h15V20.9l3.5 1.6 3-7-8-4.5c-.8 2.4-3.2 4-6 4s-5.2-1.6-6-4z"
          fill="white"
        />
        <circle cx="24" cy="27" r="3.2" fill="#2563eb" />
      </svg>
    </Box>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <HStack gap="3">
      <LogoMark />
      <Box lineHeight="1.1">
        <Text fontWeight="extrabold" fontSize="lg" letterSpacing="tight" color={inverted ? 'white' : 'fg'}>
          Pimp My T-shirt
        </Text>
        <Text fontSize="xs" fontWeight="medium" color={inverted ? 'whiteAlpha.700' : 'fg.muted'}>
          Point of sale
        </Text>
      </Box>
    </HStack>
  );
}
