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
  query StockMovements($filter: StockMovementFilter, $first: Int, $offset: Int!) {
    stockMovements(filter: $filter, first: $first, offset: $offset) {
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
      total
    }
  }
`);

export const ReceiveDeliveryDocument = graphql(`
  mutation ReceiveDelivery($input: ReceiveDeliveryInput!) {
    receiveDelivery(input: $input) {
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

export const ReceiveDeliveriesDocument = graphql(`
  mutation ReceiveDeliveries($input: ReceiveDeliveriesInput!) {
    receiveDeliveries(input: $input) {
      ...VariantFields
    }
  }
`);
