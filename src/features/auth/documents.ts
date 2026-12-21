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

/** Public: the names to tap on the login page. */
export const LoginNamesDocument = graphql(`
  query LoginNames {
    loginNames {
      id
      name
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
      hasRecoveryCode
    }
  }
`);

export const SignUpOwnerDocument = graphql(`
  mutation SignUpOwner($input: SignUpOwnerInput!) {
    signUpOwner(input: $input) {
      expiresAt
      recoveryCode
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

/** An Owner who forgot their PIN: logged in with a new one, and given a new recovery code. */
export const RecoverOwnerPinDocument = graphql(`
  mutation RecoverOwnerPin($input: RecoverOwnerPinInput!) {
    recoverOwnerPin(input: $input) {
      expiresAt
      recoveryCode
      user {
        id
      }
    }
  }
`);

export const NewRecoveryCodeDocument = graphql(`
  mutation NewRecoveryCode($pin: String!) {
    newRecoveryCode(pin: $pin)
  }
`);
