'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { NameField, PhoneField, PinField, PinLengthToggle, SelectField } from '@/components/form/fields';
import type { Role, StaffQuery } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { localPhone } from '@/lib/phone';
import { ROLE_OPTIONS } from '@/lib/roles';
import type { PinLength } from '@/lib/validation/auth';
import { newPinSchema, newStaffSchema, staffDetailsSchema, type StaffDetailsValues } from '@/lib/validation/staff';
import { CreateStaffDocument, DeactivateStaffDocument, StaffDocument, UpdateStaffDocument } from './documents';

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
  return (
    <>
      <NameField
        label="Name"
        placeholder="Full name"
        value={values.name}
        onChange={(name) => onChange((v) => ({ ...v, name }))}
        error={errors.name}
      />
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <PhoneField
          autoComplete="off"
          value={values.phone}
          onChange={(phone) => onChange((v) => ({ ...v, phone }))}
          error={errors.phone}
        />
        <SelectField
          label="Role"
          value={values.role}
          options={ROLE_OPTIONS}
          onChange={(role) => onChange((v) => ({ ...v, role }))}
          error={errors.role}
        />
      </SimpleGrid>
    </>
  );
}

/** A PIN box with its 4 / 6 digits switch; changing the length cuts the PIN to fit. */
function NewPinField<V extends { pin: string; pinLength: PinLength }>({
  label,
  values,
  onChange,
  error,
}: {
  label: string;
  values: V;
  onChange: (update: (current: V) => V) => void;
  error: string | undefined;
}) {
  return (
    <PinField
      label={label}
      action={
        <PinLengthToggle
          value={values.pinLength}
          onChange={(pinLength) => onChange((v) => ({ ...v, pinLength, pin: v.pin.slice(0, pinLength) }))}
        />
      }
      length={values.pinLength}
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

  async function submit() {
    const parsed = newStaffSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { name, phone, role, pin } = parsed.data;
    if (await errors.attempt(() => createStaff({ variables: { input: { name, phone, role, pin } } }))) onClose();
  }

  return (
    <FormDialog
      open
      onClose={onClose}
      title="Add staff"
      description="They log in with this phone number and PIN. Tell them the PIN in person."
      submitLabel="Add staff"
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <StaffDetailsFields values={values} onChange={setValues} errors={errors.fieldErrors} />
      <NewPinField label="PIN" values={values} onChange={setValues} error={errors.fieldErrors.pin} />
    </FormDialog>
  );
}

const DETAIL_FIELDS = ['name', 'phone', 'role'] as const;

export function EditStaffDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const [values, setValues] = useState({ name: member.name, phone: localPhone(member.phone), role: member.role });
  const errors = useFormErrors(DETAIL_FIELDS);
  const [updateStaff, { loading }] = useMutation(UpdateStaffDocument);

  async function submit() {
    const parsed = staffDetailsSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => updateStaff({ variables: { id: member.id, input: parsed.data } }))) onClose();
  }

  return (
    <FormDialog
      open
      onClose={onClose}
      title={`Edit ${member.name}`}
      submitLabel="Save changes"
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

  async function submit() {
    const parsed = newPinSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { pin } = parsed.data;
    if (await errors.attempt(() => updateStaff({ variables: { id: member.id, input: { pin } } }))) onClose();
  }

  return (
    <FormDialog
      open
      onClose={onClose}
      title={`New PIN for ${member.name}`}
      description="This also unlocks the account and logs them out of every device."
      submitLabel="Set new PIN"
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <NewPinField label="New PIN" values={values} onChange={setValues} error={errors.fieldErrors.pin} />
    </FormDialog>
  );
}

const NO_FIELDS = [] as const;

export function DeactivateStaffDialog({ member, onClose }: { member: StaffMember; onClose: () => void }) {
  const errors = useFormErrors(NO_FIELDS);
  const [deactivate, { loading }] = useMutation(DeactivateStaffDocument);

  async function submit() {
    if (await errors.attempt(() => deactivate({ variables: { id: member.id } }))) onClose();
  }

  return (
    <FormDialog
      open
      onClose={onClose}
      title={`Deactivate ${member.name}?`}
      submitLabel="Deactivate"
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <Text color="fg.muted">
        They are logged out at once and can no longer log in. Their past sales stay in the records. You can
        reactivate them later.
      </Text>
    </FormDialog>
  );
}
