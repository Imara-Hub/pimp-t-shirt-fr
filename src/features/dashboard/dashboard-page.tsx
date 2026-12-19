"use client";

import { useQuery } from "@apollo/client/react";
import {
  Badge,
  Flex,
  Grid,
  Heading,
  HStack,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react";
import {
  Banknote,
  Wallet,
  CalendarDays,
  Palette,
  Printer,
  ReceiptText,
  Shirt,
  TrendingUp,
  Zap,
} from "lucide-react";
import { ErrorAlert } from "@/components/error-alert";
import { Panel } from "@/components/panel";
import { StatTile } from "@/components/stat-tile";
import { MeDocument } from "@/features/auth/documents";
import {
  PricingDocument,
  ProductsDocument,
} from "@/features/catalogue/documents";
import type {
  ProductsQuery,
  Role,
} from "@/gql/graphql";
import { canOpen, isManager, takesPayment } from "@/lib/access";
import { readGraphQLError } from "@/lib/graphql/errors";
import { formatMoney } from "@/lib/money";
import { useDates, useT } from "@/lib/i18n/i18n";
import { DTF_SHEET_PRICE, DTF_SHEET_SIZE } from "@/lib/validation/print-order";
import { ReportDocument } from "@/features/reports/documents";
import { addDays, marginPercent as profitPercent } from "@/features/reports/ranges";
import { shopToday } from "@/lib/time";
import { CashierToday } from "./cashier-today";
import { DailyMoneyBars, PaymentDonut } from "./charts";
import { DashboardTodayDocument } from "./documents";
import { Balances, BusyHours, RecentSales, StockWatchlist, TodayHighlights, TopSellers, ViewAll } from "./today-panels";
import { DaySummary } from "./day-summary";
import { greeting, marginPercent } from "./summary";

/** What each role needs at a glance: prices for everyone; the week's money in charts for the people who run the shop. Low stock is the bell in the top bar. */
export function DashboardPage() {
  const me = useQuery(MeDocument).data?.me;
  const t = useT();
  const dates = useDates();
  const role = me?.role;
  const runsShop = !!role && isManager(role);
  const today = shopToday();
  // Always refreshed on open: other pages change this data, and the products list here is its own cache entry.
  const products = useQuery(ProductsDocument, {
    skip: !role,
    fetchPolicy: "cache-and-network",
  });
  const pricing = useQuery(PricingDocument, {
    skip: !role,
    fetchPolicy: "cache-and-network",
  });
  // The last seven shop days, today included: the chart, the tiles and the payment split.
  const week = useQuery(ReportDocument, {
    variables: { input: { from: addDays(today, -6), to: today } },
    skip: !runsShop,
    fetchPolicy: "cache-and-network",
  });

  const todayFigures = useQuery(DashboardTodayDocument, {
    variables: { input: { from: today, to: today } },
    skip: !runsShop,
    fetchPolicy: "cache-and-network",
  });

  if (!me || !role) return <Skeleton height="40" borderRadius="xl" />;

  const error =
    products.error ??
    pricing.error ??
    week.error ??
    todayFigures.error;
  const productList = products.data?.products;
  const prices = pricing.data;
  const report = week.data?.report;
  const todayRow = report?.days[report.days.length - 1];
  const todayReport = todayFigures.data?.report;

  return (
    <Stack gap="6">
      <Flex direction={{ base: "column", md: "row" }} justifyContent="space-between" gap="4">
        <Stack gap="1">
          <Heading size={{ base: "2xl", md: "3xl" }} fontWeight="bold" letterSpacing="tight">
            {t("dash.greeting", { greeting: t(greeting(new Date())), name: me.name.split(" ")[0] ?? me.name })}
          </Heading>
          <Text color="fg.muted">
            {dates.fullDate(new Date().toISOString())} · {runsShop ? t("dash.week") : t("dash.setup")}
          </Text>
        </Stack>
        {runsShop && <TodayHighlights today={todayReport} />}
      </Flex>

      <ErrorAlert
        message={error ? readGraphQLError(error).message : null}
        borderRadius="xl"
      />

      {runsShop ? (
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: "3", md: "4" }}>
          <StatTile
            accent="green"
            icon={Banknote}
            label={t("dash.today")}
            value={todayRow && formatMoney(todayRow.total)}
            hint={t("dash.todayHint")}
          />
          <StatTile
            accent="teal"
            icon={CalendarDays}
            label={t("dash.last7")}
            value={report && formatMoney(report.money.total)}
            hint={t("dash.last7Hint")}
          />
          <StatTile
            accent="purple"
            icon={TrendingUp}
            label={t("dash.profit")}
            value={report && formatMoney(report.margin.profit)}
            hint={
              report && profitPercent(report.margin.revenue, report.margin.profit) !== null
                ? t("dash.profitShare", { percent: profitPercent(report.margin.revenue, report.margin.profit) ?? 0 })
                : t("dash.profitHint")
            }
          />
          <StatTile
            accent="orange"
            icon={ReceiptText}
            label={t("dash.owed")}
            value={report && formatMoney(report.unpaid.total)}
            hint={
              report
                ? t(report.unpaid.count === 1 ? "dash.unpaidOne" : "dash.unpaidMany", { count: report.unpaid.count })
                : t("dash.unpaidHint")
            }
          />
        </SimpleGrid>
      ) : (
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: "3", md: "4" }}>
          <StatTile
            icon={Shirt}
            label={t("dash.onSale")}
            value={productList?.length.toString()}
            hint={t("dash.activeProducts")}
          />
          <StatTile
            accent="teal"
            icon={Printer}
            label={t("dash.sheet")}
            value={formatMoney(DTF_SHEET_PRICE)}
            hint={t("dash.perSheet", { size: DTF_SHEET_SIZE })}
          />
          <StatTile
            accent="purple"
            icon={Palette}
            label={t("print.designFee")}
            value={prices && formatMoney(prices.pricingSettings.designFee)}
            hint={t("dash.perOrder")}
          />
          <StatTile
            accent="orange"
            icon={Zap}
            label={t("print.rushFee")}
            value={prices && formatMoney(prices.pricingSettings.rushFee)}
            hint={t("dash.perRush")}
          />
        </SimpleGrid>
      )}

      {runsShop && (
        // Two columns that each stack on their own, so a short card never leaves a hole beside a tall one; the cards
        // are split so both columns end at about the same height, and the last card of each stretches to the same
        // bottom line. On phones it is one column in the same order.
        <Grid templateColumns={{ base: "1fr", xl: "3fr 2fr" }} gap="6">
          <Stack gap="6" minWidth="0" css={LAST_CARD_FILLS}>
            <Panel
              title={t("dash.moneyChart")}
              description={t("dash.moneyChartNote")}
              action={<ViewAll href="/reports">{t("nav.reports")}</ViewAll>}
            >
              <DailyMoneyBars days={report?.days} />
            </Panel>
            <RecentSales today={today} />
            <TopSellers today={todayReport} />
          </Stack>
          <Stack gap="6" minWidth="0" css={LAST_CARD_FILLS}>
            <Panel title={t("dash.howPaid")} description={t("dash.howPaidNote")} icon={Wallet}>
              <PaymentDonut methods={report?.byMethod} caption={t("dash.daysCaption")} />
            </Panel>
            <BusyHours today={todayReport} />
            <Balances unpaid={report?.unpaid} />
            <StockWatchlist />
          </Stack>
        </Grid>
      )}

      {runsShop && <DaySummary />}
      {role && takesPayment(role) && <CashierToday />}

      <PriceList role={role} products={productList} />
    </Stack>
  );
}

/** The bottom card of a dashboard column grows to meet the other column's bottom. */
const LAST_CARD_FILLS = { "& > :last-child": { flexGrow: 1 } } as const;

/** Columns shown only from tablets up. */
const WIDE_ONLY = { display: { base: "none", md: "table-cell" } } as const;

/** Green from a 20% margin up, orange below it. */
function MarginBadge({ margin }: { margin: number }) {
  return (
    <Badge
      size="sm"
      variant="subtle"
      colorPalette={margin < 20 ? "orange" : "green"}
    >
      {margin}%
    </Badge>
  );
}

/** Every active t-shirt and its price; cost and margin when this role may see them. */
function PriceList({
  role,
  products,
}: {
  role: Role;
  products: ProductsQuery["products"] | undefined;
}) {
  const showCost = products?.some((product) => product.cost !== null) ?? false;
  const t = useT();
  return (
    <Panel
      title={t("dash.prices")}
      description={t("dash.pricesNote")}
      action={
        canOpen(role, "/products") && <ViewAll href="/products">{t("dash.manage")}</ViewAll>
      }
    >
      {!products ? (
        <Skeleton height="24" />
      ) : products.length === 0 ? (
        <Text color="fg.muted" fontSize="sm">
          {t("dash.noShirts")}
        </Text>
      ) : (
        <Table.Root size="sm" variant="line">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>{t("dash.shirt")}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t("dash.price")}</Table.ColumnHeader>
              {showCost && (
                <Table.ColumnHeader textAlign="end" {...WIDE_ONLY}>
                  {t("dash.cost")}
                </Table.ColumnHeader>
              )}
              {showCost && (
                <Table.ColumnHeader textAlign="end" {...WIDE_ONLY}>
                  {t("dash.margin")}
                </Table.ColumnHeader>
              )}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {products.map((product) => {
              const margin =
                product.cost === null
                  ? null
                  : marginPercent(product.price, product.cost);
              return (
                <Table.Row key={product.id} data-testid="price-row">
                  <Table.Cell>
                    <HStack gap="2">
                      <Text fontWeight="medium">{product.name}</Text>
                      <Badge size="sm" variant="outline">
                        {product.code}
                      </Badge>
                    </HStack>
                    <Text fontSize="xs" color="fg.muted">
                      {t(`productType.${product.type}`)}
                    </Text>
                  </Table.Cell>
                  <Table.Cell textAlign="end" whiteSpace="nowrap">
                    <Text fontWeight="semibold">
                      {formatMoney(product.price)}
                    </Text>
                    {/* On phones cost and margin sit under the price instead of in their own columns. */}
                    {product.cost !== null && (
                      <HStack
                        gap="1.5"
                        justifyContent="flex-end"
                        display={{ base: "flex", md: "none" }}
                      >
                        <Text fontSize="xs" color="fg.muted">
                          {t("dash.costAmount", { amount: formatMoney(product.cost) })}
                        </Text>
                        {margin !== null && <MarginBadge margin={margin} />}
                      </HStack>
                    )}
                  </Table.Cell>
                  {showCost && (
                    <Table.Cell
                      textAlign="end"
                      color="fg.muted"
                      whiteSpace="nowrap"
                      {...WIDE_ONLY}
                    >
                      {product.cost === null ? "—" : formatMoney(product.cost)}
                    </Table.Cell>
                  )}
                  {showCost && (
                    <Table.Cell textAlign="end" {...WIDE_ONLY}>
                      {margin !== null && <MarginBadge margin={margin} />}
                    </Table.Cell>
                  )}
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Root>
      )}
    </Panel>
  );
}
