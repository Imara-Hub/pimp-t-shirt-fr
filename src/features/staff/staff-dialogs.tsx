'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { NameField, PhoneField, PinField, PinLengthToggle, SelectField } from '@/components/form/fields';
import type { Role, StaffQuery } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { localPhone } from '@/lib/phone';
import { isManager } from '@/lib/access';
import { useT } from '@/lib/i18n/i18n';
import { ROLES } from '@/lib/roles';
import { pinEntrySchema, type PinLength } from '@/lib/validation/auth';
import { newStaffSchema, staffDetailsSchema, type StaffDetailsValues } from '@/lib/validation/staff';
import { CreateStaffDocument, DeactivateStaffDocument, StaffDocument, UpdateStaffDocument } from './documents';
import { notifySaved } from '@/components/toaster';

export type StaffMember = StaffQuery['users'][number];

/** Name, phone and role: the same three boxes when adding and when editing. */
function StaffDetailsFields<V extends StaffDetailsValues>({
  values,
  onChange,
  errors,
}: {
  values: V;
  onChange: (update: (current: V) => V) => void;
  errors: Partial<Record<keyof StaffDetailsValues, string>>;
}) {
  const t = useT();
  return (
    <>
      <NameField
        label={t('common.name')}
        placeholder={t('common.fullName')}
        value={values.name}
        onChange={(name) => onChange((v) => ({ ...v, name }))}
        error={errors.name}
      />
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <PhoneField
          label={t('staff.phoneOptional')}
          autoComplete="off"
          value={values.phone}
          onChange={(phone) => onChange((v) => ({ ...v, phone }))}
          error={errors.phone}
        />
        <SelectField
          label={t('staff.role')}
          value={values.role}
          options={ROLES.map((role) => ({ value: role, label: t(`role.${role}`) }))}
          onChange={(role) => onChange((v) => ({ ...v, role }))}
          error={errors.role}
        />
      </SimpleGrid>
    </>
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

const NEW_FIELDS = ['name', 'phone', 'role', 'pin'] as const;

export function AddStaffDialog({ onClose }: { onClose: () => void }) {
  const [values, setValues] = useState({ name: '', phone: '', role: 'CASHIER' as Role, pin: '', pinLength: 4 as PinLength });
  const errors = useFormErrors(NEW_FIELDS);
  const [createStaff, { loading }] = useMutation(CreateStaffDocument, { refetchQueries: [StaffDocument] });
  const t = useT();

  const sixOnly = isManager(values.role);

  async function submit() {
    const parsed = newStaffSchema.safeParse(sixOnly ? { ...values, pinLength: 6 } : values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { name, phone, role, pin } = parsed.data;
    if (await errors.attempt(() => createStaff({ variables: { input: { name, phone, role, pin } } }))) {
      notifySaved(t('toast.added', { name }));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('staff.add')}
      description={t('staff.addHint')}
      submitLabel={t('staff.add')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <StaffDetailsFields values={values} onChange={setValues} errors={errors.fieldErrors} />
      <NewPinField label={t('staff.pin')} values={values} onChange={setValues} error={errors.fieldErrors.pin} sixOnly={sixOnly} />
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
      <StaffDetailsFields values={values} onChange={setValues} errors={errors.fieldErrors} />
    </FormDialog>
  );
}

const PIN_FIELDS = ['pin'] as const;

export function ResetPinDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const [values, setValues] = useState({ pin: '', pinLength: 4 as PinLength });
  const errors = useFormErrors(PIN_FIELDS);
  const [updateStaff, { loading }] = useMutation(UpdateStaffDocument);
  const t = useT();
  const sixOnly = isManager(member.role);

  async function submit() {
    const parsed = pinEntrySchema.safeParse(sixOnly ? { ...values, pinLength: 6 } : values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { pin } = parsed.data;
    if (await errors.attempt(() => updateStaff({ variables: { id: member.id, input: { pin } } }))) {
      notifySaved(t('toast.newPin', { name: member.name }));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('staff.newPinFor', { name: member.name })}
      description={t('staff.pinHint')}
      submitLabel={t('staff.setPin')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <NewPinField label={t('staff.newPin')} values={values} onChange={setValues} error={errors.fieldErrors.pin} sixOnly={sixOnly} />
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
