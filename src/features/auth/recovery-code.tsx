'use client';

import { Alert, Box, Button, HStack, Stack, Text } from '@chakra-ui/react';
import { Check, Copy, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { LabeledSwitch } from '@/components/labeled-switch';
import { useT } from '@/lib/i18n/i18n';

/**
 * Shows an Owner's new recovery code, once: the server keeps only a hash. Carrying on needs a nod that it is written
 * down, since losing it leaves only the server's reset.
 */
export function RecoveryCodeNotice({ code, doneLabel, onDone }: { code: string; doneLabel: string; onDone: () => void }) {
  const [kept, setKept] = useState(false);
  const [copied, setCopied] = useState(false);
  const t = useT();

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // No clipboard (e.g. plain http): the code is on screen to write down.
    }
  }

  return (
    <Stack gap="5" data-testid="recovery-code">
      <Text color="fg.muted">{t('recovery.hint')}</Text>
      <HStack
        justifyContent="space-between"
        gap="3"
        padding="4"
        borderRadius="xl"
        borderWidth="1px"
        borderColor="border.emphasized"
        background="bg.subtle"
      >
        <Box as="output" fontFamily="mono" fontSize={{ base: 'xl', sm: '2xl' }} fontWeight="bold" letterSpacing="0.08em">
          {code}
        </Box>
        <Button variant="ghost" size="sm" onClick={copy} aria-label={t('recovery.copy')}>
          {copied ? <Check /> : <Copy />}
          {copied ? t('recovery.copied') : t('recovery.copy')}
        </Button>
      </HStack>
      <Text fontSize="sm" color="fg.muted">
        {t('recovery.once')}
      </Text>
      <LabeledSwitch label={t('recovery.kept')} checked={kept} onChange={setKept} />
      <Button size="lg" fontWeight="semibold" disabled={!kept} onClick={onDone}>
        {doneLabel}
      </Button>
    </Stack>
  );
}

/** Shown to an Owner who has no recovery code yet (Owners from before codes, or added by another Owner). */
export function RecoveryCodeReminder({ onMake }: { onMake: () => void }) {
  const t = useT();
  return (
    <Alert.Root status="warning" marginBottom="6" borderRadius="xl" alignItems="center">
      <Alert.Indicator>
        <KeyRound />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>{t('recovery.reminderTitle')}</Alert.Title>
        <Alert.Description>{t('recovery.reminderHint')}</Alert.Description>
      </Alert.Content>
      <Button size="sm" variant="outline" flexShrink={0} onClick={onMake}>
        {t('recovery.make')}
      </Button>
    </Alert.Root>
  );
}
