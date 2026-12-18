import { graphql } from '@/gql';

export const ReportDocument = graphql(`
  query Report($input: ReportInput!) {
    report(input: $input) {
      from
      to
      money {
        salesCount
        tillSales
        tillRefunds
        printPayments
        printRefunds
        total
      }
      days {
        date
        salesCount
        tillNet
        printNet
        total
      }
      byMethod {
        method
        amount
      }
      margin {
        revenue
        cost
        profit
      }
      shirtsSold
      printOrdersTaken
      unpaid {
        count
        total
        orders {
          id
          number
          balance
          dueDate
          customer {
            id
            name
          }
        }
      }
      stock {
        onHand
        reserved
        available
        lowCount
        outCount
        costValue
        priceValue
      }
      shifts {
        id
        userName
        closedAt
        expectedCash
        countedCash
        cashDifference
      }
      cashDifference
    }
  }
`);
