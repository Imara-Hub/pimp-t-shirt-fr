import { graphql } from '@/gql';

/** Today's best sellers, busy hours and biggest sale, for the top of the dashboard. */
export const DashboardTodayDocument = graphql(`
  query DashboardToday($input: ReportInput!) {
    report(input: $input) {
      from
      to
      shirtsSold
      biggestSale
      topSellers {
        productName
        quantity
      }
      byHour {
        hour
        salesCount
      }
    }
  }
`);
