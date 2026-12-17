import { graphql } from '@/gql';

/** Every shift field the screens use, so queries and mutations keep the cache complete. */
export const ShiftFieldsFragment = graphql(`
  fragment ShiftFields on Shift {
    id
    userName
    status
    openedAt
    closedAt
    closedByName
    openingFloat
    salesCount
    refundsCount
    takings {
      method
      amount
    }
    expectedCash
    countedCash
    cashDifference
    note
  }
`);

export const MyShiftDocument = graphql(`
  query MyShift {
    myShift {
      ...ShiftFields
    }
  }
`);

export const ShiftsDocument = graphql(`
  query Shifts($filter: ShiftFilter, $first: Int!, $after: ID) {
    shifts(filter: $filter, first: $first, after: $after) {
      items {
        ...ShiftFields
      }
      nextCursor
    }
  }
`);

export const OpenShiftDocument = graphql(`
  mutation OpenShift($input: OpenShiftInput!) {
    openShift(input: $input) {
      ...ShiftFields
    }
  }
`);

export const CloseShiftDocument = graphql(`
  mutation CloseShift($id: ID!, $input: CloseShiftInput!) {
    closeShift(id: $id, input: $input) {
      ...ShiftFields
    }
  }
`);
