import { graphql } from '@/gql';

/** Every customer field the screens use, so queries and mutations keep the cache complete. */
export const CustomerFieldsFragment = graphql(`
  fragment CustomerFields on Customer {
    id
    name
    phone
    note
  }
`);

export const CustomersDocument = graphql(`
  query Customers($search: String, $first: Int!, $offset: Int!) {
    customers(search: $search, first: $first, offset: $offset) {
      items {
        ...CustomerFields
      }
      total
    }
  }
`);

export const CreateCustomerDocument = graphql(`
  mutation CreateCustomer($input: CreateCustomerInput!) {
    createCustomer(input: $input) {
      ...CustomerFields
    }
  }
`);

export const UpdateCustomerDocument = graphql(`
  mutation UpdateCustomer($id: ID!, $input: UpdateCustomerInput!) {
    updateCustomer(id: $id, input: $input) {
      ...CustomerFields
    }
  }
`);

export const CustomerSummaryDocument = graphql(`
  query CustomerSummary {
    customerSummary {
      total
      newThisMonth
      owingCount
      owingTotal
    }
  }
`);
