import { graphql } from '@/gql';

export const LoginDocument = graphql(`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      expiresAt
    }
  }
`);

export const MeDocument = graphql(`
  query Me {
    me {
      id
      name
      phone
      role
    }
  }
`);

export const SignUpOwnerDocument = graphql(`
  mutation SignUpOwner($input: SignUpOwnerInput!) {
    signUpOwner(input: $input) {
      token
      expiresAt
    }
  }
`);

export const SetupStatusDocument = graphql(`
  query SetupStatus {
    setupStatus {
      needsSetup
    }
  }
`);
