import { graphql } from '@/gql';

/** Every variant field the stock screens use, so queries and mutations keep the cache complete. */
export const VariantFieldsFragment = graphql(`
  fragment VariantFields on Variant {
    id
    colour
    size
    sku
    onHand
    reserved
    available
    low
    product {
      id
      name
      code
      price
    }
  }
`);

export const StockDocument = graphql(`
  query Stock($productId: ID, $search: String) {
    stock(productId: $productId, search: $search) {
      ...VariantFields
    }
  }
`);

export const LowStockDocument = graphql(`
  query LowStock {
    lowStock {
      ...VariantFields
    }
  }
`);

export const StockMovementsDocument = graphql(`
  query StockMovements($filter: StockMovementFilter, $first: Int, $after: ID) {
    stockMovements(filter: $filter, first: $first, after: $after) {
      items {
        id
        reason
        quantity
        onHandAfter
        reservedAfter
        note
        actorName
        createdAt
        variant {
          ...VariantFields
        }
      }
      nextCursor
    }
  }
`);

export const ReceiveStockDocument = graphql(`
  mutation ReceiveStock($input: ReceiveStockInput!) {
    receiveStock(input: $input) {
      ...VariantFields
    }
  }
`);

export const AdjustStockDocument = graphql(`
  mutation AdjustStock($input: AdjustStockInput!) {
    adjustStock(input: $input) {
      ...VariantFields
    }
  }
`);
