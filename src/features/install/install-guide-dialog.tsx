'use client';

import { Box, Button, Code, Flex, List, Text } from '@chakra-ui/react';
import { ViewDialog } from '@/components/dialog-shell';
import type { MessageKey } from '@/lib/i18n/en';
import { useT } from '@/lib/i18n/i18n';
import type { InstallHow } from '@/lib/install-platform';

const STEPS: Record<Exclude<InstallHow, 'desktop-firefox'>, MessageKey[]> = {
  ios: ['install.ios.1', 'install.ios.2', 'install.ios.3', 'install.ios.4'],
  'mac-safari': ['install.mac.1', 'install.mac.2', 'install.mac.3'],
  'android-firefox': ['install.firefoxAndroid.1', 'install.firefoxAndroid.2', 'install.firefoxAndroid.3'],
  'browser-menu': ['install.menu.1', 'install.menu.2', 'install.menu.3'],
};

/** Step by step, for browsers that have no install button of their own (Safari, Firefox) or have not offered one. */
export function InstallGuideDialog({ how, onClose }: { how: InstallHow; onClose: () => void }) {
  const t = useT();
  return (
    <ViewDialog
      title={t('install.title')}
      description={t('install.why')}
      onClose={onClose}
      footer={<Button onClick={onClose}>{t('install.done')}</Button>}
    >
      {how === 'desktop-firefox' ? (
        <Box data-testid="install-steps">
          <Text>{t('install.firefoxDesktop')}</Text>
          <Code marginTop="3" paddingX="3" paddingY="2" borderRadius="lg" fontSize="md" wordBreak="break-all">
            {window.location.origin}
          </Code>
        </Box>
      ) : (
        <List.Root as="ol" gap="4" variant="plain" data-testid="install-steps">
          {STEPS[how].map((step, index) => (
            <List.Item key={step} alignItems="flex-start" gap="3">
              <Flex
                boxSize="7"
                flexShrink={0}
                alignItems="center"
                justifyContent="center"
                borderRadius="full"
                background="brand.subtle"
                color="brand.fg"
                fontWeight="bold"
                fontSize="sm"
              >
                {index + 1}
              </Flex>
              <Text paddingTop="0.5">{t(step)}</Text>
            </List.Item>
          ))}
        </List.Root>
      )}
    </ViewDialog>
  );
}
