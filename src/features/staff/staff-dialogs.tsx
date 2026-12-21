'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { NameField, PhoneField, PinField, PinLengthToggle, SegmentedControl, SelectField } from '@/components/form/fields';
import type { InviteKind, Role, StaffQuery } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { localPhone } from '@/lib/phone';
import { isManager } from '@/lib/access';
import { useT } from '@/lib/i18n/i18n';
import { ROLES } from '@/lib/roles';
import { pinEntrySchema, type PinLength } from '@/lib/validation/auth';
import { inviteStaffSchema, newStaffSchema, staffDetailsSchema } from '@/lib/validation/staff';
import {
  CreateStaffDocument,
  DeactivateStaffDocument,
  InvitesDocument,
  InviteStaffDocument,
  PinResetLinkDocument,
  StaffDocument,
  UpdateStaffDocument,
} from './documents';
import { InviteLinkDialog } from './invite-link';
import { notifySaved } from '@/components/toaster';

export type StaffMember = StaffQuery['users'][number];

/** How someone gets a PIN: the Owner sets it now, or sends a link so they choose it themselves. */
type PinWay = 'now' | 'link';

function PinWayControl({ value, onChange }: { value: PinWay; onChange: (way: PinWay) => void }) {
  const t = useT();
  const options = [
    { value: 'now' as const, label: t('staff.pinNow') },
    { value: 'link' as const, label: t('staff.pinByLink') },
  ];
  return <SegmentedControl label={t('staff.howPin')} value={value} options={options} onChange={onChange} />;
}

function StaffNameField({ value, onChange, error }: { value: string; onChange: (name: string) => void; error: string | undefined }) {
  const t = useT();
  return <NameField label={t('common.name')} placeholder={t('common.fullName')} value={value} onChange={onChange} error={error} />;
}

function StaffPhoneField({ value, onChange, error }: { value: string; onChange: (phone: string) => void; error: string | undefined }) {
  const t = useT();
  return <PhoneField label={t('staff.phoneOptional')} autoComplete="off" value={value} onChange={onChange} error={error} />;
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

/**
 * A PIN box with its 4 / 6 digits switch; changing the length cuts the PIN to fit. For an Owner or Manager
 * (`sixOnly`) there is no switch: their PIN has 6 digits.
 */
function NewPinField<V extends { pin: string; pinLength: PinLength }>({
  label,
  values,
  onChange,
  error,
  sixOnly,
}: {
  label: string;
  values: V;
  onChange: (update: (current: V) => V) => void;
  error: string | undefined;
  sixOnly: boolean;
}) {
  return (
    <PinField
      label={label}
      action={
        sixOnly ? undefined : (
          <PinLengthToggle
            value={values.pinLength}
            onChange={(pinLength) => onChange((v) => ({ ...v, pinLength, pin: v.pin.slice(0, pinLength) }))}
          />
        )
      }
      length={sixOnly ? 6 : values.pinLength}
      value={values.pin}
      onChange={(pin) => onChange((v) => ({ ...v, pin }))}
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

const NEW_FIELDS = ['name', 'phone', 'role', 'pin'] as const;

/**
 * The Owner adds someone either with a PIN they choose now (told in person), or by a link they send, where the
 * person chooses their own PIN.
 */
export function AddStaffDialog({ onClose }: { onClose: () => void }) {
  const [way, setWay] = useState<PinWay>('now');
  const [values, setValues] = useState({ name: '', phone: '', role: 'CASHIER' as Role, pin: '', pinLength: 4 as PinLength });
  const [made, setMade] = useState<MadeLink | null>(null);
  const errors = useFormErrors(NEW_FIELDS);
  const [createStaff, { loading: creating }] = useMutation(CreateStaffDocument, { refetchQueries: [StaffDocument] });
  const [inviteStaff, { loading: inviting }] = useMutation(InviteStaffDocument, { refetchQueries: [InvitesDocument] });
  const t = useT();

  const sixOnly = isManager(values.role);

  async function submit() {
    if (way === 'link') {
      const parsed = inviteStaffSchema.safeParse(values);
      if (!parsed.success) return errors.showInvalid(parsed.error);
      await errors.attempt(async () => {
        const { data } = await inviteStaff({ variables: { input: parsed.data } });
        if (data) setMade({ kind: 'JOIN', name: parsed.data.name, token: data.inviteStaff.token });
      });
      return;
    }
    const parsed = newStaffSchema.safeParse(sixOnly ? { ...values, pinLength: 6 } : values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { name, phone, role, pin } = parsed.data;
    if (await errors.attempt(() => createStaff({ variables: { input: { name, phone, role, pin } } }))) {
      notifySaved(t('toast.added', { name }));
      onClose();
    }
  }

  if (made) return <InviteLinkDialog {...made} onClose={onClose} />;

  return (
    <FormDialog
      onClose={onClose}
      title={t('staff.add')}
      description={t(way === 'now' ? 'staff.addHint' : 'staff.addLinkHint')}
      submitLabel={t(way === 'now' ? 'staff.add' : 'staff.makeLink')}
      loading={creating || inviting}
      formError={errors.formError}
      onSubmit={submit}
    >
      <PinWayControl value={way} onChange={setWay} />
      <StaffNameField value={values.name} onChange={(name) => setValues((v) => ({ ...v, name }))} error={errors.fieldErrors.name} />
      {way === 'now' ? (
        <>
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
            <StaffPhoneField value={values.phone} onChange={(phone) => setValues((v) => ({ ...v, phone }))} error={errors.fieldErrors.phone} />
            <RoleField value={values.role} onChange={(role) => setValues((v) => ({ ...v, role }))} error={errors.fieldErrors.role} />
          </SimpleGrid>
          <NewPinField label={t('staff.pin')} values={values} onChange={setValues} error={errors.fieldErrors.pin} sixOnly={sixOnly} />
        </>
      ) : (
        <RoleField value={values.role} onChange={(role) => setValues((v) => ({ ...v, role }))} error={errors.fieldErrors.role} />
      )}
    </FormDialog>
  );
}

const DETAIL_FIELDS = ['name', 'phone', 'role'] as const;

export function EditStaffDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const [values, setValues] = useState({ name: member.name, phone: member.phone ? localPhone(member.phone) : '', role: member.role });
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
        <StaffPhoneField value={values.phone} onChange={(phone) => setValues((v) => ({ ...v, phone }))} error={errors.fieldErrors.phone} />
        <RoleField value={values.role} onChange={(role) => setValues((v) => ({ ...v, role }))} error={errors.fieldErrors.role} />
      </SimpleGrid>
    </FormDialog>
  );
}

const PIN_FIELDS = ['pin'] as const;

/** A new PIN for `member`: set now (also unlocks and logs them out everywhere), or a link so they choose it. */
export function NewPinDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const [way, setWay] = useState<PinWay>('now');
  const [values, setValues] = useState({ pin: '', pinLength: 4 as PinLength });
  const [token, setToken] = useState<string | null>(null);
  const errors = useFormErrors(PIN_FIELDS);
  const [updateStaff, { loading: saving }] = useMutation(UpdateStaffDocument);
  const [makeLink, { loading: linking }] = useMutation(PinResetLinkDocument, { refetchQueries: [InvitesDocument] });
  const t = useT();
  const sixOnly = isManager(member.role);

  async function submit() {
    if (way === 'link') {
      await errors.attempt(async () => {
        const { data } = await makeLink({ variables: { userId: member.id } });
        if (data) setToken(data.pinResetLink.token);
      });
      return;
    }
    const parsed = pinEntrySchema.safeParse(sixOnly ? { ...values, pinLength: 6 } : values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { pin } = parsed.data;
    if (await errors.attempt(() => updateStaff({ variables: { id: member.id, input: { pin } } }))) {
      notifySaved(t('toast.newPin', { name: member.name }));
      onClose();
    }
  }

  if (token) return <InviteLinkDialog kind="PIN_RESET" name={member.name} token={token} onClose={onClose} />;

  return (
    <FormDialog
      onClose={onClose}
      title={t('staff.newPinFor', { name: member.name })}
      submitLabel={t(way === 'now' ? 'staff.setPin' : 'staff.makeLink')}
      loading={saving || linking}
      formError={errors.formError}
      onSubmit={submit}
    >
      <PinWayControl value={way} onChange={setWay} />
      {way === 'now' ? (
        <>
          <Text color="fg.muted">{t('staff.pinHint')}</Text>
          <NewPinField label={t('staff.newPin')} values={values} onChange={setValues} error={errors.fieldErrors.pin} sixOnly={sixOnly} />
        </>
      ) : (
        <Text color="fg.muted">{t('staff.resetHint', { name: member.name })}</Text>
      )}
    </FormDialog>
  );
}

const NO_FIELDS = [] as const;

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
