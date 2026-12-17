import { Box, HStack, Text, type BoxProps } from '@chakra-ui/react';
import NextImage from 'next/image';
import logo from '../../public/logo.png';

/** The shop's logo on a small white tile (the artwork has a white background). */
export function LogoMark({ size = '11', ...props }: { size?: BoxProps['width'] } & BoxProps) {
  return (
    <Box
      width={size}
      height={size}
      flexShrink={0}
      overflow="hidden"
      borderRadius="xl"
      background="white"
      borderWidth="1px"
      borderColor="border.muted"
      boxShadow="xs"
      {...props}
    >
      <NextImage src={logo} alt="Pimp My T-shirt logo" style={{ width: '100%', height: '100%' }} priority />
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
