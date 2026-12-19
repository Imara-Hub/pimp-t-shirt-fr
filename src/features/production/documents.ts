import { graphql } from '@/gql';

export const PrintJobFieldsFragment = graphql(`
  fragment PrintJobFields on PrintJob {
    id
    number
    customerName
    productName
    colour
    sizes {
      size
      quantity
    }
    shirtCount
    placements {
      position
      printSize
    }
    sheets
    designUrl
    notes
    dueDate
    rush
    stage
    overdue
    history {
      stage
      note
      actorName
      at
    }
    misprints {
      size
      quantity
      reason
      wasteCost
      actorName
      at
    }
  }
`);

export const PrintJobsDocument = graphql(`
  query PrintJobs($filter: PrintJobFilter) {
    printJobs(filter: $filter) {
      ...PrintJobFields
    }
  }
`);

export const MovePrintJobDocument = graphql(`
  mutation MovePrintJob($id: ID!, $input: MovePrintJobInput!) {
    movePrintJob(id: $id, input: $input) {
      ...PrintJobFields
    }
  }
`);

export const LogSpoilageDocument = graphql(`
  mutation LogSpoilage($id: ID!, $input: LogSpoilageInput!) {
    logSpoilage(id: $id, input: $input) {
      ...PrintJobFields
    }
  }
`);
