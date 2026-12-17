import { z } from 'zod';
import { readGraphQLError } from '@/lib/graphql/errors';

type FieldErrors<F extends string> = Partial<Record<F, string>>;

/** First message per form field, for the fields a form actually has. */
function pickFieldErrors<F extends string>(
  fields: readonly F[],
  messageFor: (field: F) => string | undefined,
): FieldErrors<F> {
  const picked: FieldErrors<F> = {};
  for (const field of fields) {
    const message = messageFor(field);
    if (message) picked[field] = message;
  }
  return picked;
}

/** Field messages from a failed zod parse. */
export function zodFieldErrors<F extends string>(fields: readonly F[], error: z.ZodError): FieldErrors<F> {
  const flat: Record<string, string[] | undefined> = z.flattenError(error).fieldErrors;
  return pickFieldErrors(fields, (field) => flat[field]?.[0]);
}

/**
 * Splits a failed request into messages under the form's fields, or one message for the whole form
 * when no field is to blame (wrong PIN, server unreachable, already set up).
 */
export function serverErrors<F extends string>(
  fields: readonly F[],
  error: unknown,
): { fieldErrors: FieldErrors<F>; formError: string | null } {
  const readable = readGraphQLError(error);
  const fieldErrors = pickFieldErrors(fields, (field) => readable.fieldErrors[field]);
  return { fieldErrors, formError: Object.keys(fieldErrors).length > 0 ? null : readable.message };
}
