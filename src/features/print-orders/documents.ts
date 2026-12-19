import { graphql } from '@/gql';

export const PrintOrderFieldsFragment = graphql(`
  fragment PrintOrderFields on PrintOrder {
    id
    number
    status
    stage
    overdue
    readyAt
    uncollected
    collected {
      actorName
      at
    }
    customer {
      id
      name
      phone
      balanceOwed
    }
    productName
    colour
    placements {
      position
      printSize
    }
    designUrl
    notes
    dueDate
    rush
    depositPercent
    depositDue
    lines {
      kind
      size
      sku
      quantity
      unitPrice
      lineTotal
    }
    shirtCount
    total
    paid
    balance
    payments {
      method
      amount
      reference
      cashierName
      paidAt
    }
    cancellation {
      reason
      actorName
      refunds {
        method
        amount
      }
      cancelledAt
    }
    createdByName
    createdAt
  }
`);

export const PrintOrdersDocument = graphql(`
  query PrintOrders($filter: PrintOrderFilter, $first: Int!, $offset: Int!) {
    printOrders(filter: $filter, first: $first, offset: $offset) {
      items {
        ...PrintOrderFields
      }
      total
    }
  }
`);

export const QuotePrintOrderDocument = graphql(`
  query QuotePrintOrder($input: PrintOrderQuoteInput!) {
    quotePrintOrder(input: $input) {
      total
      depositDue
      lines {
        kind
        size
        quantity
        unitPrice
        lineTotal
      }
    }
  }
`);

export const CreatePrintOrderDocument = graphql(`
  mutation CreatePrintOrder($input: CreatePrintOrderInput!) {
    createPrintOrder(input: $input) {
      ...PrintOrderFields
    }
  }
`);

export const AddPrintOrderPaymentDocument = graphql(`
  mutation AddPrintOrderPayment($id: ID!, $input: AddPrintOrderPaymentInput!) {
    addPrintOrderPayment(id: $id, input: $input) {
      ...PrintOrderFields
    }
  }
`);

export const CancelPrintOrderDocument = graphql(`
  mutation CancelPrintOrder($id: ID!, $input: CancelPrintOrderInput!) {
    cancelPrintOrder(id: $id, input: $input) {
      ...PrintOrderFields
    }
  }
`);

export const CollectPrintOrderDocument = graphql(`
  mutation CollectPrintOrder($id: ID!, $input: CollectPrintOrderInput) {
    collectPrintOrder(id: $id, input: $input) {
      ...PrintOrderFields
    }
  }
`);

export const PrintOrderSummaryDocument = graphql(`
  query PrintOrderSummary {
    printOrderSummary {
      openCount
      readyCount
      lateCount
      owingCount
      owingTotal
    }
  }
`);
