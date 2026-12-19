'use client';

import { Box, Button, HStack } from '@chakra-ui/react';
import { MessageCircle } from 'lucide-react';
import { CopyButton } from '@/components/copy-button';
import { ViewDialog } from '@/components/dialog-shell';
import type { InviteKind } from '@/gql/graphql';
import { useT } from '@/lib/i18n/i18n';

export const INVITE_KINDS = ['JOIN', 'PIN_RESET'] as const satisfies readonly InviteKind[];

/** Where a link's token is used. */
export function joinUrl(token: string): string {
  return `${window.location.origin}/join/${token}`;
}

/**
 * A new link, shown once (the server keeps only its hash): copy it, or open WhatsApp with a message holding it, to
 * send to `name`.
 */
export function InviteLinkDialog({
  kind,
  name,
  token,
  onClose,
}: {
  kind: InviteKind;
  name: string;
  token: string;
  onClose: () => void;
}) {
  const t = useT();
  const link = joinUrl(token);
  const message = t(kind === 'JOIN' ? 'staff.joinMessage' : 'staff.resetMessage', { name, link });
  return (
    <ViewDialog
      title={t('staff.linkFor', { name })}
      description={t('staff.linkHint')}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('recovery.done')}
          </Button>
          <Button asChild colorPalette="green" fontWeight="bold">
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
              <MessageCircle />
              {t('staff.whatsapp')}
            </a>
          </Button>
        </>
      }
    >
      <HStack
        justifyContent="space-between"
        gap="3"
        padding="3"
        borderRadius="xl"
        borderWidth="1px"
        borderColor="border.emphasized"
        background="bg.subtle"
      >
        <Box as="output" data-testid="invite-link" fontFamily="mono" fontSize="sm" wordBreak="break-all">
          {link}
        </Box>
        <CopyButton text={link} label={t('staff.copyLink')} copiedLabel={t('staff.copied')} />
      </HStack>
    </ViewDialog>
  );
}
