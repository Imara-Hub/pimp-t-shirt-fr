import { Box, type BoxProps } from '@chakra-ui/react';
import NextImage from 'next/image';
import logo from '../../public/logo.png';

/**
 * The shop's logo, which already spells the name. The artwork has a white background: `framed` puts it on a rounded
 * white tile for coloured or tinted backgrounds; on white (the sidebar) it stands on its own.
 */
export function Logo({ size = '11', framed = true, ...props }: { size?: BoxProps['width']; framed?: boolean } & BoxProps) {
  return (
    <Box
      width={size}
      height={size}
      flexShrink={0}
      overflow="hidden"
      {...(framed ? { borderRadius: 'xl', background: 'white', borderWidth: '1px', borderColor: 'border.muted', boxShadow: 'xs' } : {})}
      {...props}
    >
      <NextImage src={logo} alt="Pimp My T-shirt" style={{ width: '100%', height: '100%' }} priority />
    </Box>
  );
}
