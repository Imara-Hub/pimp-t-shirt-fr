'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Avatar, Badge, Button, HStack, Stack, Table, Text } from '@chakra-ui/react';
import { KeyRound, Pencil, Printer, Receipt, ShoppingCart, UserCheck, UserMinus, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { DataTable, LoadingRows, NoWrapCell, RowButton } from '@/components/data-table';
import { ErrorAlert } from '@/components/error-alert';
import { StatRow } from '@/components/stat-row';
import { StatTile } from '@/components/stat-tile';
import type { Role, StaffQuery } from '@/gql/graphql';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatPhone } from '@/lib/phone';
import { useT } from '@/lib/i18n/i18n';
import { StaffDocument, UpdateStaffDocument } from './documents';
import {
  AddStaffDialog,
  DeactivateStaffDialog,
  EditStaffDialog,
  NewPinDialog,
  type StaffMember,
} from './staff-dialogs';
import { PendingInvites } from './pending-invites';
import { monthSalesLabel, StaffSalesDialog } from './staff-sales-dialog';
import { notifySaved } from '@/components/toaster';

type OpenDialog = { kind: 'edit' | 'pin' | 'deactivate' | 'sales'; member: StaffMember } | null;

export function StaffPage() {
  const { data, error } = useQuery(StaffDocument);
  const { data: meData } = useQuery(MeDocument);
  const [adding, setAdding] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updateStaff] = useMutation(UpdateStaffDocument);
  const t = useT();

  async function reactivate(member: StaffMember) {
    setActionError(null);
    try {
      await updateStaff({ variables: { id: member.id, input: { active: true } } });
      notifySaved(t('toast.reactivated', { name: member.name }));
    } catch (failure) {
      setActionError(readGraphQLError(failure).message);
    }
  }

  const close = () => setDialog(null);

  return (
    <>
      <PageHeader
        title={t('nav.staff')}
        description={t('staff.description')}
        action={
          <Button onClick={() => setAdding(true)} fontWeight="bold">
            <UserPlus />
            {t('staff.add')}
          </Button>
        }
      />

      <StaffFigures staff={data?.users} />

      <ErrorAlert message={actionError ?? (error ? readGraphQLError(error).message : null)} marginBottom="4" />

      <Stack gap="6">
      <PendingInvites onError={setActionError} />

      <DataTable
        title={t('table.staff')}
        description={t('table.staffNote')}
        columns={[
          { label: t('common.name') },
          { label: t('col.role') },
          { label: t('col.monthSales') },
          { label: t('common.status') },
          { label: '' },
        ]}
      >
        {data
          ? data.users.map((member) => (
              <StaffRow
                key={member.id}
                member={member}
                isMe={member.id === meData?.me.id}
                onSales={() => setDialog({ kind: 'sales', member })}
                onEdit={() => setDialog({ kind: 'edit', member })}
                onResetPin={() => setDialog({ kind: 'pin', member })}
                onDeactivate={() => setDialog({ kind: 'deactivate', member })}
                onReactivate={() => void reactivate(member)}
              />
            ))
          : !error && <LoadingRows />}
      </DataTable>
      </Stack>

      {adding && <AddStaffDialog onClose={() => setAdding(false)} />}
      {dialog?.kind === 'edit' && <EditStaffDialog member={dialog.member} onClose={close} />}
      {dialog?.kind === 'pin' && <NewPinDialog member={dialog.member} onClose={close} />}
      {dialog?.kind === 'deactivate' && <DeactivateStaffDialog member={dialog.member} onClose={close} />}
      {dialog?.kind === 'sales' && <StaffSalesDialog member={dialog.member} onClose={close} />}
    </>
  );
}

interface StaffRowProps {
  member: StaffMember;
  isMe: boolean;
  onSales: () => void;
  onEdit: () => void;
  onResetPin: () => void;
  onDeactivate: () => void;
  onReactivate: () => void;
}

function StaffRow({ member, isMe, onSales, onEdit, onResetPin, onDeactivate, onReactivate }: StaffRowProps) {
  // Print operators do not sell at the till.
  const sells = member.role !== 'PRINT_OPERATOR';
  const t = useT();
  const name = { name: member.name };
  return (
    <Table.Row data-testid="staff-row" opacity={member.active ? 1 : 0.6}>
      <Table.Cell>
        <HStack gap="3">
          <Avatar.Root size="sm">
            <Avatar.Fallback name={member.name} />
          </Avatar.Root>
          {/* The phone sits under the name, which keeps the row's buttons in view on a laptop. */}
          <Stack gap="0">
            <HStack gap="2">
              <Text fontWeight="semibold" whiteSpace="nowrap">
                {member.name}
              </Text>
              {isMe && (
                <Badge size="sm" variant="outline">
                  {t('staff.you')}
                </Badge>
              )}
            </HStack>
            {member.phone && (
              <Text fontSize="sm" color="fg.muted" whiteSpace="nowrap">
                {formatPhone(member.phone)}
              </Text>
            )}
          </Stack>
        </HStack>
      </Table.Cell>
      <Table.Cell>
        <Badge size="sm" variant="subtle" colorPalette={member.role === 'OWNER' ? 'brand' : 'gray'}>
          {t(`role.${member.role}`)}
        </Badge>
      </Table.Cell>
      <NoWrapCell data-testid="staff-month-sales">
        {sells && member.salesThisMonth && monthSalesLabel(t, member.salesThisMonth)}
      </NoWrapCell>
      <Table.Cell>
        <Badge size="sm" variant="subtle" colorPalette={member.active ? 'green' : 'red'}>
          {member.active ? t('common.active') : t('common.inactive')}
        </Badge>
      </Table.Cell>
      <Table.Cell>
        <HStack gap="2" justifyContent="flex-end">
          {sells && (
            <RowButton onClick={onSales} aria-label={t('staff.salesBy', name)}>
              <Receipt />
              {t('staff.sales')}
            </RowButton>
          )}
          <RowButton onClick={onEdit} aria-label={t('common.editName', name)}>
            <Pencil />
            {t('common.edit')}
          </RowButton>
          <RowButton onClick={onResetPin} aria-label={t('staff.newPinFor', name)}>
            <KeyRound />
            {t('staff.newPin')}
          </RowButton>
          {member.active
            ? !isMe && (
                <RowButton danger onClick={onDeactivate} aria-label={t('common.deactivateName', name)}>
                  <UserMinus />
                  {t('common.deactivate')}
                </RowButton>
              )
            : (
                <RowButton onClick={onReactivate} aria-label={t('common.reactivateName', name)}>
                  <UserCheck />
                  {t('common.reactivate')}
                </RowButton>
              )}
        </HStack>
      </Table.Cell>
    </Table.Row>
  );
}

/** Who is on the team: everyone, those who can log in, and the active cashiers and print operators. */
function StaffFigures({ staff }: { staff: StaffQuery['users'] | undefined }) {
  const t = useT();
  const active = staff?.filter((member) => member.active);
  const count = (role?: Role) => active && String(active.filter((member) => !role || member.role === role).length);
  return (
    <StatRow>
      <StatTile icon={Users} label={t('staffTiles.team')} value={staff && String(staff.length)} hint={t('staffTiles.teamHint')} />
      <StatTile accent="green" icon={UserCheck} label={t('staffTiles.active')} value={count()} hint={t('staffTiles.activeHint')} />
      <StatTile accent="teal" icon={ShoppingCart} label={t('staffTiles.cashiers')} value={count('CASHIER')} hint={t('staffTiles.cashiersHint')} />
      <StatTile accent="purple" icon={Printer} label={t('staffTiles.printers')} value={count('PRINT_OPERATOR')} hint={t('staffTiles.printersHint')} />
    </StatRow>
  );
}
