"use client";

import { useQuery } from "@apollo/client/react";
import {
  Badge,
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
  ArrowRight,
  Banknote,
  CalendarDays,
  Palette,
  Printer,
  ReceiptText,
  Shirt,
  TrendingUp,
  Zap,
} from "lucide-react";
import NextLink from "next/link";
import { ErrorAlert } from "@/components/error-alert";
import { Panel } from "@/components/panel";
import { StatTile } from "@/components/stat-tile";
import { MeDocument } from "@/features/auth/documents";
import {
  PricingDocument,
  ProductsDocument,
} from "@/features/catalogue/documents";
import type {
  PricingQuery,
  ProductsQuery,
  Role,
} from "@/gql/graphql";
import { canOpen, isManager, takesPayment } from "@/lib/access";
import { readGraphQLError } from "@/lib/graphql/errors";
import { formatMoney } from "@/lib/money";
import { useT } from "@/lib/i18n/i18n";
import { DTF_SHEET_PRICE, DTF_SHEET_SIZE } from "@/lib/validation/print-order";
import { AmountRow } from "@/components/amount-row";
import { ReportDocument } from "@/features/reports/documents";
import { addDays, marginPercent as profitPercent } from "@/features/reports/ranges";
import { shopToday } from "@/lib/time";
import { CashierToday } from "./cashier-today";
import { DailyMoneyChart, PaymentMethodBars } from "./charts";
import { DaySummary } from "./day-summary";
import { greeting, marginPercent } from "./summary";

/** What each role needs at a glance: prices for everyone; the week's money in charts for the people who run the shop. Low stock is the bell in the top bar. */
export function DashboardPage() {
  const me = useQuery(MeDocument).data?.me;
  const t = useT();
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

  if (!me || !role) return <Skeleton height="40" borderRadius="2xl" />;

  const error =
    products.error ??
    pricing.error ??
    week.error;
  const productList = products.data?.products;
  const prices = pricing.data;
  const report = week.data?.report;
  const todayRow = report?.days[report.days.length - 1];

  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading size={{ base: "2xl", md: "3xl" }} letterSpacing="tight">
          {t("dash.greeting", { greeting: t(greeting(new Date())), name: me.name.split(" ")[0] ?? me.name })}
        </Heading>
        <Text color="fg.muted">
          {runsShop ? t("dash.week") : t("dash.setup")}
        </Text>
      </Stack>

      <ErrorAlert
        message={error ? readGraphQLError(error).message : null}
        borderRadius="xl"
      />

      {runsShop ? (
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: "3", md: "4" }}>
          <StatTile
            icon={Banknote}
            label={t("dash.today")}
            value={todayRow && formatMoney(todayRow.total)}
            hint={t("dash.todayHint")}
          />
          <StatTile
            icon={CalendarDays}
            label={t("dash.last7")}
            value={report && formatMoney(report.money.total)}
            hint={t("dash.last7Hint")}
          />
          <StatTile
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
            icon={Printer}
            label={t("dash.sheet")}
            value={formatMoney(DTF_SHEET_PRICE)}
            hint={t("dash.perSheet", { size: DTF_SHEET_SIZE })}
          />
          <StatTile
            icon={Palette}
            label={t("print.designFee")}
            value={prices && formatMoney(prices.pricingSettings.designFee)}
            hint={t("dash.perOrder")}
          />
          <StatTile
            icon={Zap}
            label={t("print.rushFee")}
            value={prices && formatMoney(prices.pricingSettings.rushFee)}
            hint={t("dash.perRush")}
          />
        </SimpleGrid>
      )}

      {runsShop && <DaySummary />}
      {role && takesPayment(role) && <CashierToday />}

      {runsShop && (
        <Grid
          templateColumns={{ base: "1fr", xl: "2fr 1fr" }}
          gap="6"
          alignItems="stretch"
        >
          <Panel
            title={t("dash.moneyChart")}
            action={<ViewAll href="/reports">{t("nav.reports")}</ViewAll>}
          >
            <DailyMoneyChart days={report?.days} />
          </Panel>
          <Panel title={t("dash.howPaid")}>
            <PaymentMethodBars methods={report?.byMethod} />
          </Panel>
        </Grid>
      )}

      <Grid
        templateColumns={{ base: "1fr", xl: "1fr 1fr" }}
        gap="6"
        alignItems="start"
      >
        <PriceList role={role} products={productList} />
        <PrintPrices pricing={prices} />
      </Grid>
    </Stack>
  );
}

function ViewAll({
  href,
  children,
}: {
  href: "/products" | "/pricing" | "/reports";
  children: string;
}) {
  return (
    <NextLink href={href}>
      <HStack
        gap="1"
        fontSize="sm"
        fontWeight="semibold"
        color="brand.fg"
        _hover={{ textDecoration: "underline" }}
      >
        <Text>{children}</Text>
        <ArrowRight size={14} />
      </HStack>
    </NextLink>
  );
}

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

/** What printing costs the customer: the DTF sheet and the order fees. */
function PrintPrices({ pricing }: { pricing: PricingQuery | undefined }) {
  const t = useT();
  return (
    <Panel title={t("dash.printPrices")}>
      {!pricing ? (
        <Skeleton height="24" />
      ) : (
        <Stack gap="2" data-testid="print-prices">
          <AmountRow left={t("dash.sheetLine", { size: DTF_SHEET_SIZE })} right={formatMoney(DTF_SHEET_PRICE)} />
          <AmountRow left={t("dash.designLine")} right={formatMoney(pricing.pricingSettings.designFee)} />
          <AmountRow left={t("dash.rushLine")} right={formatMoney(pricing.pricingSettings.rushFee)} />
        </Stack>
      )}
    </Panel>
  );
}
