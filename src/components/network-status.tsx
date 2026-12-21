'use client';

import { HStack, Text } from '@chakra-ui/react';
import { WifiOff } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { useT } from '@/lib/i18n/i18n';
import { plusSafe } from '@/lib/safe-area';

function subscribe(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

/** A bar over the page while this device has no internet, so nobody is surprised when a sale cannot be saved. */
export function NetworkStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const t = useT();
  if (online) return null;
  return (
    <HStack
      role="status"
      data-testid="offline-banner"
      position="fixed"
      top={plusSafe('0.75rem', 'top')}
      left="50%"
      transform="translateX(-50%)"
      zIndex="toast"
      gap="2"
      paddingX="4"
      paddingY="2"
      borderRadius="full"
      background="red.solid"
      color="red.contrast"
      boxShadow="lg"
      maxWidth="calc(100vw - 2rem)"
    >
      <WifiOff size={16} />
      <Text fontSize="sm" fontWeight="semibold">
        {t('shell.offline')}
      </Text>
    </HStack>
  );
}
