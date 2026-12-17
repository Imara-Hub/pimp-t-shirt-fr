import { graphql } from '@/gql';

/** Every sale field the screens use, so queries and mutations keep the cache complete. */
export const SaleFieldsFragment = graphql(`
  fragment SaleFields on Sale {
    id
    number
    status
    cashierName
    createdAt
    total
    customer {
      id
      name
      phone
    }
    lines {
      sku
      productName
      colour
      size
      quantity
      unitPrice
      lineTotal
    }
    payments {
      method
      amount
      reference
    }
    refund {
      reason
      actorName
      refundedAt
    }
  }
`);

export const SalesDocument = graphql(`
  query Sales($filter: SaleFilter, $first: Int!, $after: ID) {
    sales(filter: $filter, first: $first, after: $after) {
      items {
        ...SaleFields
      }
      nextCursor
    }
  }
`);

export const CreateSaleDocument = graphql(`
  mutation CreateSale($input: CreateSaleInput!) {
    createSale(input: $input) {
      ...SaleFields
    }
  }
`);

export const RefundSaleDocument = graphql(`
  mutation RefundSale($id: ID!, $input: RefundSaleInput!) {
    refundSale(id: $id, input: $input) {
      ...SaleFields
    }
  }
`);
