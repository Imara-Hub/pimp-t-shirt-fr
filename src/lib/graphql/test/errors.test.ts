import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { describe, expect, it } from 'vitest';
import { hasErrorCode, readGraphQLError } from '../errors';

function graphQLError(message: string, extensions: Record<string, unknown>) {
  return new CombinedGraphQLErrors({ errors: [{ message, extensions }] });
}

describe('readGraphQLError', () => {
  it('reads the code, message and field issues of BAD_USER_INPUT', () => {
    const error = graphQLError('Invalid input.', {
      code: 'BAD_USER_INPUT',
      issues: [{ path: 'phone', message: 'already exists' }],
    });
    expect(readGraphQLError(error)).toEqual({
      code: 'BAD_USER_INPUT',
      message: 'Invalid input.',
      fieldErrors: { phone: 'already exists' },
    });
  });

  it('reads a plain error without issues', () => {
    const error = graphQLError('Invalid phone number or PIN.', { code: 'UNAUTHENTICATED' });
    expect(readGraphQLError(error)).toMatchObject({ code: 'UNAUTHENTICATED', fieldErrors: {} });
  });

  it('explains network failures', () => {
    expect(readGraphQLError(new TypeError('Failed to fetch'))).toMatchObject({
      code: null,
      message: 'Cannot reach the server. Check your connection and try again.',
    });
  });
});

describe('hasErrorCode', () => {
  it('finds a code among the errors', () => {
    expect(hasErrorCode(graphQLError('x', { code: 'UNAUTHENTICATED' }), 'UNAUTHENTICATED')).toBe(true);
    expect(hasErrorCode(graphQLError('x', { code: 'FORBIDDEN' }), 'UNAUTHENTICATED')).toBe(false);
    expect(hasErrorCode(new Error('x'), 'UNAUTHENTICATED')).toBe(false);
  });
});
