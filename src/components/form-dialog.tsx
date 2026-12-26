'use client';

import { Button, Dialog, Stack } from '@chakra-ui/react';
import type { FormEvent, ReactNode } from 'react';
import { DialogHeading, DialogShell } from './dialog-shell';
import { ErrorAlert } from './error-alert';
import { useT } from '@/lib/i18n/i18n';

interface FormDialogProps {
  onClose: () => void;
  title: string;
  description?: string;
  submitLabel: string;
  loading: boolean;
  formError: string | null;
  onSubmit: () => void;
  /** Red submit button, for actions like deactivating. */
  danger?: boolean;
  /** `lg` for a wide form (a table). */
  size?: 'md' | 'lg' | 'xl';
  children?: ReactNode;
}

/** A centred dialog holding one form, with Cancel and a submit button. Shown while rendered. */
export function FormDialog({
  onClose,
  title,
  description,
  submitLabel,
  loading,
  formError,
  onSubmit,
  danger = false,
  size = 'md',
  children,
}: FormDialogProps) {
  const t = useT();
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <DialogShell onClose={onClose} size={size}>
      <form onSubmit={handleSubmit} noValidate>
        <DialogHeading title={title} description={description} />
        <Dialog.Body>
          <Stack gap="5">
            <ErrorAlert message={formError} />
            {children}
          </Stack>
        </Dialog.Body>
        <Dialog.Footer>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={loading} colorPalette={danger ? 'red' : 'brand'} fontWeight="bold">
            {submitLabel}
          </Button>
        </Dialog.Footer>
      </form>
    </DialogShell>
  );
}
