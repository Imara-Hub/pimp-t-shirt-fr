'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Table, Text } from '@chakra-ui/react';
import { X } from 'lucide-react';
import { DataTable, NoWrapCell, RowButton } from '@/components/data-table';
import type { InvitesQuery } from '@/gql/graphql';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useDates, useT } from '@/lib/i18n/i18n';
import { notifySaved } from '@/components/toaster';
import { CancelInviteDocument, InvitesDocument } from './documents';

type Invite = InvitesQuery['invites'][number];

/** Links sent but not used yet, each with a Cancel. Hidden while there are none. */
export function PendingInvites({ onError }: { onError: (message: string | null) => void }) {
  const { data } = useQuery(InvitesDocument);
  const [cancelInvite] = useMutation(CancelInviteDocument, { refetchQueries: [InvitesDocument] });
  const dates = useDates();
  const t = useT();

  async function cancel(invite: Invite) {
    onError(null);
    try {
      await cancelInvite({ variables: { id: invite.id } });
      notifySaved(t('staff.linkCancelled', { name: invite.name }));
    } catch (failure) {
      onError(readGraphQLError(failure).message);
    }
  }

  if (!data?.invites.length) return null;
  return (
    <DataTable
      title={t('staff.waiting')}
      description={t('staff.waitingNote')}
      columns={[{ label: t('common.name') }, { label: t('col.role') }, { label: t('common.status') }, { label: '' }]}
    >
      {data.invites.map((invite) => (
        <Table.Row key={invite.id} data-testid="invite-row">
          <Table.Cell>
            <Text fontWeight="semibold">{invite.name}</Text>
          </Table.Cell>
          <Table.Cell>
            <Badge size="sm" variant="subtle">
              {t(`role.${invite.role}`)}
            </Badge>
          </Table.Cell>
          <NoWrapCell>
            <Badge size="sm" variant="subtle" colorPalette="orange">
              {t(`invite.kind.${invite.kind}`)}
            </Badge>{' '}
            <Text as="span" fontSize="sm" color="fg.muted">
              {t('staff.expires', { time: dates.time(invite.expiresAt) })}
            </Text>
          </NoWrapCell>
          <Table.Cell textAlign="end">
            <RowButton danger onClick={() => void cancel(invite)} aria-label={t('staff.cancelLinkFor', { name: invite.name })}>
              <X />
              {t('staff.cancelLink')}
            </RowButton>
          </Table.Cell>
        </Table.Row>
      ))}
    </DataTable>
  );
}
