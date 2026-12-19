'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { NameField, PhoneField, SelectField } from '@/components/form/fields';
import type { InviteKind, Role, StaffQuery } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { localPhone } from '@/lib/phone';
import { useT } from '@/lib/i18n/i18n';
import { ROLES } from '@/lib/roles';
import { inviteStaffSchema, staffDetailsSchema } from '@/lib/validation/staff';
import {
  DeactivateStaffDocument,
  InvitesDocument,
  InviteStaffDocument,
  PinResetLinkDocument,
  UpdateStaffDocument,
} from './documents';
import { InviteLinkDialog } from './invite-link';
import { notifySaved } from '@/components/toaster';

export type StaffMember = StaffQuery['users'][number];

function StaffNameField({ value, onChange, error }: { value: string; onChange: (name: string) => void; error: string | undefined }) {
  const t = useT();
  return <NameField label={t('common.name')} placeholder={t('common.fullName')} value={value} onChange={onChange} error={error} />;
}

function RoleField({ value, onChange, error }: { value: Role; onChange: (role: Role) => void; error: string | undefined }) {
  const t = useT();
  return (
    <SelectField
      label={t('staff.role')}
      value={value}
      options={ROLES.map((role) => ({ value: role, label: t(`role.${role}`) }))}
      onChange={onChange}
      error={error}
    />
  );
}

/** A link just made: shown once, to send. */
interface MadeLink {
  kind: InviteKind;
  name: string;
  token: string;
}

const INVITE_FIELDS = ['name', 'role'] as const;

/** The Owner names the new person and their role, and gets a link to send them; they type their own phone and PIN. */
export function AddStaffDialog({ onClose }: { onClose: () => void }) {
  const [values, setValues] = useState({ name: '', role: 'CASHIER' as Role });
  const [made, setMade] = useState<MadeLink | null>(null);
  const errors = useFormErrors(INVITE_FIELDS);
  const [inviteStaff, { loading }] = useMutation(InviteStaffDocument, { refetchQueries: [InvitesDocument] });
  const t = useT();

  async function submit() {
    const parsed = inviteStaffSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    await errors.attempt(async () => {
      const { data } = await inviteStaff({ variables: { input: parsed.data } });
      if (data) setMade({ kind: 'JOIN', name: parsed.data.name, token: data.inviteStaff.token });
    });
  }

  if (made) return <InviteLinkDialog {...made} onClose={onClose} />;

  return (
    <FormDialog
      onClose={onClose}
      title={t('staff.add')}
      description={t('staff.addHint')}
      submitLabel={t('staff.makeLink')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <StaffNameField value={values.name} onChange={(name) => setValues((v) => ({ ...v, name }))} error={errors.fieldErrors.name} />
      <RoleField value={values.role} onChange={(role) => setValues((v) => ({ ...v, role }))} error={errors.fieldErrors.role} />
    </FormDialog>
  );
}

const DETAIL_FIELDS = ['name', 'phone', 'role'] as const;

export function EditStaffDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const [values, setValues] = useState({ name: member.name, phone: localPhone(member.phone), role: member.role });
  const errors = useFormErrors(DETAIL_FIELDS);
  const [updateStaff, { loading }] = useMutation(UpdateStaffDocument);
  const t = useT();

  async function submit() {
    const parsed = staffDetailsSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => updateStaff({ variables: { id: member.id, input: parsed.data } }))) {
      notifySaved(t('toast.saved', { name: parsed.data.name }));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('common.editName', { name: member.name })}
      submitLabel={t('common.saveChanges')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <StaffNameField value={values.name} onChange={(name) => setValues((v) => ({ ...v, name }))} error={errors.fieldErrors.name} />
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <PhoneField
          autoComplete="off"
          value={values.phone}
          onChange={(phone) => setValues((v) => ({ ...v, phone }))}
          error={errors.fieldErrors.phone}
        />
        <RoleField value={values.role} onChange={(role) => setValues((v) => ({ ...v, role }))} error={errors.fieldErrors.role} />
      </SimpleGrid>
    </FormDialog>
  );
}

const NO_FIELDS = [] as const;

/** A link for `member` to choose a new PIN themselves; an earlier one stops working. */
export function PinResetLinkDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const [token, setToken] = useState<string | null>(null);
  const errors = useFormErrors(NO_FIELDS);
  const [makeLink, { loading }] = useMutation(PinResetLinkDocument, { refetchQueries: [InvitesDocument] });
  const t = useT();

  async function submit() {
    await errors.attempt(async () => {
      const { data } = await makeLink({ variables: { userId: member.id } });
      if (data) setToken(data.pinResetLink.token);
    });
  }

  if (token) return <InviteLinkDialog kind="PIN_RESET" name={member.name} token={token} onClose={onClose} />;

  return (
    <FormDialog
      onClose={onClose}
      title={t('staff.newPinFor', { name: member.name })}
      submitLabel={t('staff.makeLink')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <Text color="fg.muted">{t('staff.resetHint', { name: member.name })}</Text>
    </FormDialog>
  );
}

export function DeactivateStaffDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const errors = useFormErrors(NO_FIELDS);
  const [deactivate, { loading }] = useMutation(DeactivateStaffDocument);
  const t = useT();

  async function submit() {
    if (await errors.attempt(() => deactivate({ variables: { id: member.id } }))) {
      notifySaved(t('toast.deactivated', { name: member.name }));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('staff.deactivateName', { name: member.name })}
      submitLabel={t('common.deactivate')}
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <Text color="fg.muted">{t('staff.deactivateHint')}</Text>
    </FormDialog>
  );
}
