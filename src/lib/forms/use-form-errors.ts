import { useState } from 'react';
import type { z } from 'zod';
import { serverErrors, zodFieldErrors } from './field-errors';

/** Field messages and one form-wide message, filled from a zod parse or a failed request. */
export function useFormErrors<F extends string>(fields: readonly F[]) {
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<F, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  function showServer(error: unknown) {
    const errors = serverErrors(fields, error);
    setFieldErrors(errors.fieldErrors);
    setFormError(errors.formError);
  }

  return {
    fieldErrors,
    formError,
    clear() {
      setFieldErrors({});
      setFormError(null);
    },
    showInvalid(error: z.ZodError) {
      setFieldErrors(zodFieldErrors(fields, error));
      setFormError(null);
    },
    showServer,
    /** Clears old messages, runs the request, and shows its error if it fails. True when it worked. */
    async attempt(request: () => Promise<unknown>): Promise<boolean> {
      setFieldErrors({});
      setFormError(null);
      try {
        await request();
        return true;
      } catch (error) {
        showServer(error);
        return false;
      }
    },
  };
}
