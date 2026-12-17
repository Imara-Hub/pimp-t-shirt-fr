import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { z } from 'zod';

const issuesSchema = z.array(z.object({ path: z.string(), message: z.string() }));

export interface ReadableError {
  /** Backend error code, e.g. 'UNAUTHENTICATED'; null for network failures. */
  code: string | null;
  message: string;
  /** Field-level messages from BAD_USER_INPUT, keyed by field name. */
  fieldErrors: Record<string, string>;
}

const NETWORK_MESSAGE = 'Cannot reach the server. Check your connection and try again.';

/** Turns whatever Apollo threw into something a form can show. */
export function readGraphQLError(error: unknown): ReadableError {
  if (!CombinedGraphQLErrors.is(error)) {
    return { code: null, message: NETWORK_MESSAGE, fieldErrors: {} };
  }
  const first = error.errors[0];
  const code = typeof first?.extensions?.code === 'string' ? first.extensions.code : null;
  const issues = issuesSchema.safeParse(first?.extensions?.issues);
  const fieldErrors: Record<string, string> = {};
  if (issues.success) {
    for (const issue of issues.data) fieldErrors[issue.path] ??= issue.message;
  }
  return { code, message: first?.message ?? 'Something went wrong.', fieldErrors };
}

export function hasErrorCode(error: unknown, code: string): boolean {
  return CombinedGraphQLErrors.is(error) && error.errors.some((e) => e.extensions?.code === code);
}
