'use client';

import { useMutation } from '@apollo/client/react';
import { Dialog } from '@chakra-ui/react';
import { useState } from 'react';
import { DialogHeading, DialogShell } from '@/components/dialog-shell';
import { FormDialog } from '@/components/form-dialog';
import { PinField } from '@/components/form/fields';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { sixDigitPinSchema } from '@/lib/validation/auth';
import { MeDocument, NewRecoveryCodeDocument } from './documents';
import { RecoveryCodeNotice } from './recovery-code';

const FIELDS = ['pin'] as const;

/** An Owner makes a new recovery code with their PIN; the old code stops working. */
export function NewRecoveryCodeDialog({ onClose }: { onClose: () => void }) {
  const [pin, setPin] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const errors = useFormErrors(FIELDS);
  // Me learns hasRecoveryCode, so the reminder goes away.
  const [makeCode, { loading }] = useMutation(NewRecoveryCodeDocument, { refetchQueries: [MeDocument] });
  const t = useT();

  async function submit() {
    const parsed = sixDigitPinSchema.safeParse({ pin });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const made = await errors.attempt(async () => {
      const { data } = await makeCode({ variables: { pin } });
      if (data) setCode(data.newRecoveryCode);
    });
    if (!made) setPin('');
  }

  if (code) {
    return (
      <DialogShell onClose={onClose}>
        <DialogHeading title={t('recovery.title')} />
        <Dialog.Body paddingBottom="6">
          <RecoveryCodeNotice code={code} doneLabel={t('recovery.done')} onDone={onClose} />
        </Dialog.Body>
      </DialogShell>
    );
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('recovery.newTitle')}
      description={t('recovery.newHint')}
      submitLabel={t('recovery.make')}
      loading={loading}
      formError={errors.formError}
      onSubmit={() => void submit()}
    >
      <PinField label={t('login.pin')} length={6} value={pin} onChange={setPin} error={errors.fieldErrors.pin} />
    </FormDialog>
  );
}
