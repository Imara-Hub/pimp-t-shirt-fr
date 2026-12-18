'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Avatar, Badge, Box, Button, Card, Flex, HStack, Skeleton, Stack, Text } from '@chakra-ui/react';
import { KeyRound, Pencil, Receipt, UserCheck, UserMinus, UserPlus } from 'lucide-react';
import { useState } from 'react';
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

      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0" separator={<Box borderBottomWidth="1px" borderColor="border.muted" />}>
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
            : !error &&
              Array.from({ length: 3 }, (_, index) => (
                <Box key={index} padding="5">
                  <Skeleton height="10" />
                </Box>
              ))}
        </Stack>
      </Card.Root>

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
    <Flex
      data-testid="staff-row"
      direction={{ base: 'column', md: 'row' }}
      alignItems={{ base: 'stretch', md: 'center' }}
      justifyContent="space-between"
      gap="3"
      paddingX={{ base: '4', md: '6' }}
      paddingY="4"
      opacity={member.active ? 1 : 0.6}
    >
      <HStack gap="3" minWidth="0">
        <Avatar.Root size="md">
          <Avatar.Fallback name={member.name} />
        </Avatar.Root>
        <Box minWidth="0">
          <HStack gap="2" flexWrap="wrap">
            <Text fontWeight="semibold">{member.name}</Text>
            <Badge size="sm" variant="subtle" colorPalette={member.role === 'OWNER' ? 'brand' : 'gray'}>
              {t(`role.${member.role}`)}
            </Badge>
            {isMe && (
              <Badge size="sm" variant="outline">
                {t('staff.you')}
              </Badge>
            )}
            {!member.active && (
              <Badge size="sm" variant="subtle" colorPalette="red">
                {t('common.inactive')}
              </Badge>
            )}
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {formatPhone(member.phone)}
          </Text>
          {sells && member.salesThisMonth && (
            <Text fontSize="sm" color="fg.muted" data-testid="staff-month-sales">
              {monthSalesLabel(t, member.salesThisMonth)}
            </Text>
          )}
        </Box>
      </HStack>

      <HStack gap="1" flexWrap="wrap" marginLeft={{ base: '-2', md: '0' }} justifyContent={{ base: 'flex-start', md: 'flex-end' }}>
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
              <Button
                size="xs"
                variant="ghost"
                colorPalette="red"
                onClick={onDeactivate}
                aria-label={t('common.deactivateName', name)}
              >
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
    </Flex>
  );
}
