import { graphql } from '@/gql';

/** Every staff field the screens use, so queries and mutations keep the cache complete. */
export const StaffFieldsFragment = graphql(`
  fragment StaffFields on User {
    id
    name
    phone
    role
    active
    salesThisMonth {
      count
      total
    }
  }
`);

export const StaffDocument = graphql(`
  query Staff {
    users {
      ...StaffFields
    }
  }
`);

export const CreateStaffDocument = graphql(`
  mutation CreateStaff($input: CreateUserInput!) {
    createUser(input: $input) {
      ...StaffFields
    }
  }
`);

export const UpdateStaffDocument = graphql(`
  mutation UpdateStaff($id: ID!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) {
      ...StaffFields
    }
  }
`);

export const DeactivateStaffDocument = graphql(`
  mutation DeactivateStaff($id: ID!) {
    deactivateUser(id: $id) {
      id
      active
    }
  }
`);
