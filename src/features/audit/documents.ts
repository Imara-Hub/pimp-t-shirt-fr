import { graphql } from '@/gql';

export const AuditLogDocument = graphql(`
  query AuditLog($filter: AuditLogFilter, $first: Int, $offset: Int!) {
    auditLog(filter: $filter, first: $first, offset: $offset) {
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
      total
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
