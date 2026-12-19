import type { MockLink } from '@apollo/client/testing';
import { MeDocument } from '@/features/auth/documents';
import type { Role } from '@/gql/graphql';

/** The logged-in user, as the Me query returns them. */
export function meMock(role: Role, id = 'me-1', mustChangePin = false): MockLink.MockedResponse {
  return {
    request: { query: MeDocument },
    result: { data: { me: { __typename: 'User', id, name: 'Neema Mushi', phone: '+255754000000', role, mustChangePin, hasRecoveryCode: true } } },
    maxUsageCount: Number.POSITIVE_INFINITY,
  };
}
