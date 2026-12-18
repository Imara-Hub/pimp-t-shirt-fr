'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Avatar, Badge, Button, HStack, Table, Text } from '@chakra-ui/react';
import { KeyRound, Pencil, Receipt, UserCheck, UserMinus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { DataTable, LoadingRows, NoWrapCell } from '@/components/data-table';
import { ErrorAlert } from '@/components/error-alert';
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
  ResetPinDialog,
  type StaffMember,
} from './staff-dialogs';
import { monthSalesLabel, StaffSalesDialog } from './staff-sales-dialog';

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

      <ErrorAlert message={actionError ?? (error ? readGraphQLError(error).message : null)} marginBottom="4" />

      <DataTable
        columns={[
          { label: t('common.name') },
          { label: t('col.phone') },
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

      {adding && <AddStaffDialog onClose={() => setAdding(false)} />}
      {dialog?.kind === 'edit' && <EditStaffDialog member={dialog.member} onClose={close} />}
      {dialog?.kind === 'pin' && <ResetPinDialog member={dialog.member} onClose={close} />}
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
          <Text fontWeight="semibold" whiteSpace="nowrap">
            {member.name}
          </Text>
          {isMe && (
            <Badge size="sm" variant="outline">
              {t('staff.you')}
            </Badge>
          )}
        </HStack>
      </Table.Cell>
      <NoWrapCell>{formatPhone(member.phone)}</NoWrapCell>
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
        <HStack gap="1" justifyContent="flex-end">
          {sells && (
            <Button size="xs" variant="ghost" onClick={onSales} aria-label={t('staff.salesBy', name)}>
              <Receipt />
              {t('staff.sales')}
            </Button>
          )}
          <Button size="xs" variant="ghost" onClick={onEdit} aria-label={t('common.editName', name)}>
            <Pencil />
            {t('common.edit')}
          </Button>
          <Button size="xs" variant="ghost" onClick={onResetPin} aria-label={t('staff.newPinFor', name)}>
            <KeyRound />
            {t('staff.newPin')}
          </Button>
          {member.active
            ? !isMe && (
                <Button size="xs" variant="ghost" colorPalette="red" onClick={onDeactivate} aria-label={t('common.deactivateName', name)}>
                  <UserMinus />
                  {t('common.deactivate')}
                </Button>
              )
            : (
                <Button size="xs" variant="ghost" onClick={onReactivate} aria-label={t('common.reactivateName', name)}>
                  <UserCheck />
                  {t('common.reactivate')}
                </Button>
              )}
        </HStack>
      </Table.Cell>
    </Table.Row>
  );
}
