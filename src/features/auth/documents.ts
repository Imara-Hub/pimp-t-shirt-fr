import { graphql } from '@/gql';

/** The login itself comes back as an HttpOnly cookie; the page only learns who logged in and until when. */
export const LoginDocument = graphql(`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      expiresAt
      user {
        id
      }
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
      mustChangePin
    }
  }
`);

export const SignUpOwnerDocument = graphql(`
  mutation SignUpOwner($input: SignUpOwnerInput!) {
    signUpOwner(input: $input) {
      expiresAt
      user {
        id
      }
    }
  }
`);

export const ChangeMyPinDocument = graphql(`
  mutation ChangeMyPin($input: ChangeMyPinInput!) {
    changeMyPin(input: $input) {
      expiresAt
      user {
        id
        mustChangePin
      }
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
