import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client';
import { ErrorLink } from '@apollo/client/link/error';
import { hasErrorCode } from '../graphql/errors';

interface ClientOptions {
  /** Who is logged in, or null: each person gets their own client and cache. The browser sends the login cookie. */
  userId: string | null;
  /** Called when the backend says the session is no longer valid. */
  onUnauthenticated: () => void;
}

/** Operations where UNAUTHENTICATED is an ordinary answer (wrong PIN), not an expired session. */
const PUBLIC_OPERATIONS = new Set(['Login']);

/**
 * A report has no id; queries asking different fields of the same range (the dashboard's today figures and its Day
 * summary) merge into one entry instead of overwriting each other.
 */
const CACHE_OPTIONS = { typePolicies: { Report: { merge: true } } } as const;

/** Make one client per user, so one user never sees another user's cached data. */
export function createApolloClient({ onUnauthenticated }: ClientOptions): ApolloClient {
  const sessionLink = new ErrorLink(({ error, operation }) => {
    if (!PUBLIC_OPERATIONS.has(operation.operationName ?? '') && hasErrorCode(error, 'UNAUTHENTICATED')) {
      onUnauthenticated();
    }
  });

  // Same origin, so the browser sends the HttpOnly login cookie with every request; no script ever sees it.
  const httpLink = new HttpLink({ uri: '/graphql', credentials: 'same-origin' });

  return new ApolloClient({ link: ApolloLink.from([sessionLink, httpLink]), cache: new InMemoryCache(CACHE_OPTIONS) });
}
