import { Flex } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { Logo } from './logo';

/**
 * A light screen with soft blue glows and a faint dot pattern, so the glass tag has colour to blur.
 * The logo and the tag hanging from it sit together in the middle, sized to fit without scrolling.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Flex
      minHeight="100dvh"
      direction="column"
      alignItems="center"
      justifyContent="center"
      paddingX="4"
      paddingY={{ base: '4', sm: '6' }}
      backgroundColor="#f4f7fd"
      backgroundImage={[
        'radial-gradient(40rem 28rem at 20% 20%, rgba(59, 130, 246, 0.30), transparent 70%)',
        'radial-gradient(36rem 26rem at 85% 70%, rgba(99, 102, 241, 0.24), transparent 70%)',
        'radial-gradient(30rem 22rem at 50% 105%, rgba(14, 165, 233, 0.22), transparent 70%)',
        'radial-gradient(rgba(15, 23, 42, 0.07) 1px, transparent 1px)',
      ].join(', ')}
      backgroundSize="100% 100%, 100% 100%, 100% 100%, 22px 22px"
    >
      <Logo size="24" borderRadius="2xl" boxShadow="md" />
      {children}
    </Flex>
  );
}
