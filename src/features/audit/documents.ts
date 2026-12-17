import { graphql } from '@/gql';

export const AuditLogDocument = graphql(`
  query AuditLog($filter: AuditLogFilter, $first: Int, $after: ID) {
    auditLog(filter: $filter, first: $first, after: $after) {
      items {
        id
        actorName
        action
        entityType
        entityId
        changes {
          field
          from
          to
        }
        reason
        createdAt
      }
      nextCursor
    }
  }
`);

/** Names for the people and products an entry points to. */
export const AuditNamesDocument = graphql(`
  query AuditNames {
    users {
      id
      name
    }
    products(includeInactive: true) {
      id
      name
      code
    }
  }
`);
