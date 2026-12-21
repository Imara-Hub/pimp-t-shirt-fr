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

export const InviteFieldsFragment = graphql(`
  fragment InviteFields on Invite {
    id
    kind
    name
    role
    expiresAt
  }
`);

export const InvitesDocument = graphql(`
  query Invites {
    invites {
      ...InviteFields
    }
  }
`);

export const InviteStaffDocument = graphql(`
  mutation InviteStaff($input: InviteStaffInput!) {
    inviteStaff(input: $input) {
      token
      invite {
        ...InviteFields
      }
    }
  }
`);

export const PinResetLinkDocument = graphql(`
  mutation PinResetLink($userId: ID!) {
    pinResetLink(userId: $userId) {
      token
      invite {
        ...InviteFields
      }
    }
  }
`);

export const CancelInviteDocument = graphql(`
  mutation CancelInvite($id: ID!) {
    cancelInvite(id: $id) {
      id
    }
  }
`);

/** Public: what a link is for. */
export const JoinInviteDocument = graphql(`
  query JoinInvite($token: String!) {
    invite(token: $token) {
      kind
      name
      role
    }
  }
`);

export const AcceptInviteDocument = graphql(`
  mutation AcceptInvite($input: AcceptInviteInput!) {
    acceptInvite(input: $input) {
      expiresAt
      user {
        id
      }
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
