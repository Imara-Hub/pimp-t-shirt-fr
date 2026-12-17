"use client";

import { useQuery } from "@apollo/client/react";
import {
  Badge,
  Box,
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
import { AuditLogDocument } from "@/features/audit/documents";
import { ACTION_LABELS, actorLabel } from "@/features/audit/labels";
import { formatTime } from "@/lib/time";
import {
  PricingDocument,
  ProductsDocument,
} from "@/features/catalogue/documents";
import { StaffDocument } from "@/features/staff/documents";
import { LowStockDocument } from "@/features/stock/documents";
import { stockLevel, variantLabel, type Variant } from "@/features/stock/stock";
import type {
  AuditLogQuery,
  PricingQuery,
  ProductsQuery,
  Role,
  StaffQuery,
} from "@/gql/graphql";
import { canOpen, isManager } from "@/lib/access";
import { readGraphQLError } from "@/lib/graphql/errors";
import { formatMoney } from "@/lib/money";
import { ROLE_LABELS, ROLES } from "@/lib/roles";
import {
  findPrintPrice,
  PRINT_SIDES,
  PRINT_SIZES,
  PRODUCT_TYPE_LABELS,
  sidesLabel,
} from "@/lib/validation/catalogue";
import { ReportDocument } from "@/features/reports/documents";
import { addDays, marginPercent as profitPercent } from "@/features/reports/ranges";
import { shopToday } from "@/lib/time";
import { DailyMoneyChart, PaymentMethodBars } from "./charts";
import { greeting, marginPercent, PRINT_SLOT_COUNT } from "./summary";

/** What each role needs at a glance: prices for everyone; the week's money in charts, recent changes and the team for the people who run the shop. */
export function DashboardPage() {
  const me = useQuery(MeDocument).data?.me;
  const role = me?.role;
  const isOwner = role === "OWNER";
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
  const staff = useQuery(StaffDocument, {
    skip: !isOwner,
    fetchPolicy: "cache-and-network",
  });
  const lowStock = useQuery(LowStockDocument, {
    skip: !role,
    fetchPolicy: "cache-and-network",
  });
  // The last seven shop days, today included: the chart, the tiles and the payment split.
  const week = useQuery(ReportDocument, {
    variables: { input: { from: addDays(today, -6), to: today } },
    skip: !runsShop,
    fetchPolicy: "cache-and-network",
  });
  const audit = useQuery(AuditLogDocument, {
    variables: { first: 5 },
    skip: !isOwner,
    fetchPolicy: "cache-and-network",
  });

  if (!me || !role) return <Skeleton height="40" borderRadius="2xl" />;

  const error =
    products.error ??
    pricing.error ??
    lowStock.error ??
    staff.error ??
    week.error ??
    audit.error;
  const productList = products.data?.products;
  const prices = pricing.data;
  const report = week.data?.report;
  const todayRow = report?.days[report.days.length - 1];

  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading size={{ base: "2xl", md: "3xl" }} letterSpacing="tight">
          {greeting(new Date())}, {me.name.split(" ")[0]}
        </Heading>
        <Text color="fg.muted">
          {runsShop
            ? "Here is how the shop is doing this week."
            : "Here is how the shop is set up today."}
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
            label="Money in today"
            value={todayRow && formatMoney(todayRow.total)}
            hint="Till sales and print orders"
          />
          <StatTile
            icon={CalendarDays}
            label="Last 7 days"
            value={report && formatMoney(report.money.total)}
            hint="Money in, less refunds"
          />
          <StatTile
            icon={TrendingUp}
            label="Profit, 7 days"
            value={report && formatMoney(report.margin.profit)}
            hint={
              report && profitPercent(report.margin.revenue, report.margin.profit) !== null
                ? `${profitPercent(report.margin.revenue, report.margin.profit)}% of what was sold`
                : "On what was sold"
            }
          />
          <StatTile
            icon={ReceiptText}
            label="Still owed"
            value={report && formatMoney(report.unpaid.total)}
            hint={
              report
                ? `${report.unpaid.count} unpaid print ${report.unpaid.count === 1 ? "order" : "orders"}`
                : "Unpaid print orders"
            }
          />
        </SimpleGrid>
      ) : (
        <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: "3", md: "4" }}>
          <StatTile
            icon={Shirt}
            label="T-shirts on sale"
            value={productList?.length.toString()}
            hint="Active products"
          />
          <StatTile
            icon={Printer}
            label="Print prices set"
            value={
              prices && `${prices.printPrices.length} of ${PRINT_SLOT_COUNT}`
            }
            hint="Sizes A6 to A3"
          />
          <StatTile
            icon={Palette}
            label="Design fee"
            value={prices && formatMoney(prices.pricingSettings.designFee)}
            hint="Per print order"
          />
          <StatTile
            icon={Zap}
            label="Rush fee"
            value={prices && formatMoney(prices.pricingSettings.rushFee)}
            hint="Per rush order"
          />
        </SimpleGrid>
      )}

      {runsShop && (
        <Grid
          templateColumns={{ base: "1fr", xl: "2fr 1fr" }}
          gap="6"
          alignItems="stretch"
        >
          <Panel
            title="Money in, last 7 days"
            action={<ViewAll href="/reports">Reports</ViewAll>}
          >
            <DailyMoneyChart days={report?.days} />
          </Panel>
          <Panel title="How customers paid">
            <PaymentMethodBars methods={report?.byMethod} />
          </Panel>
        </Grid>
      )}

      <Grid
        templateColumns={{
          base: "1fr",
          xl: runsShop ? "2fr 1fr" : "1fr 1fr",
        }}
        gap="6"
        alignItems="start"
      >
        {runsShop ? (
          <Stack gap="6" minWidth="0">
            <PriceList role={role} products={productList} />
            <PrintPriceTable pricing={prices} />
          </Stack>
        ) : (
          <>
            <PriceList role={role} products={productList} />
            <PrintPriceTable pricing={prices} />
            <LowStock variants={lowStock.data?.lowStock} />
          </>
        )}
        {runsShop && (
          <Stack gap="6" minWidth="0">
            <LowStock variants={lowStock.data?.lowStock} />
            {isOwner && <RecentChanges entries={audit.data?.auditLog.items} />}
            {isOwner && <Team users={staff.data?.users} />}
          </Stack>
        )}
      </Grid>
    </Stack>
  );
}

function ViewAll({
  href,
  children,
}: {
  href: "/products" | "/pricing" | "/stock" | "/audit" | "/staff" | "/reports";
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
  return (
    <Panel
      title="T-shirt prices"
      action={
        canOpen(role, "/products") && <ViewAll href="/products">Manage</ViewAll>
      }
    >
      {!products ? (
        <Skeleton height="24" />
      ) : products.length === 0 ? (
        <Text color="fg.muted" fontSize="sm">
          No t-shirts yet.
        </Text>
      ) : (
        <Table.Root size="sm" variant="line">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>T-shirt</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">Price</Table.ColumnHeader>
              {showCost && (
                <Table.ColumnHeader textAlign="end" {...WIDE_ONLY}>
                  Cost
                </Table.ColumnHeader>
              )}
              {showCost && (
                <Table.ColumnHeader textAlign="end" {...WIDE_ONLY}>
                  Margin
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
                      {PRODUCT_TYPE_LABELS[product.type]}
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
                          Cost {formatMoney(product.cost)}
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

/** The DTF print prices as a small table: one row per size. */
function PrintPriceTable({ pricing }: { pricing: PricingQuery | undefined }) {
  return (
    <Panel title="DTF print prices">
      {!pricing ? (
        <Skeleton height="24" />
      ) : (
        <Table.Root size="sm" variant="line">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>Size</Table.ColumnHeader>
              {PRINT_SIDES.map((sides) => (
                <Table.ColumnHeader key={sides} textAlign="end">
                  {sidesLabel(sides)}
                </Table.ColumnHeader>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {PRINT_SIZES.map((size) => (
              <Table.Row key={size}>
                <Table.Cell fontWeight="semibold">{size}</Table.Cell>
                {PRINT_SIDES.map((sides) => {
                  const price = findPrintPrice(
                    pricing.printPrices,
                    size,
                    sides,
                  )?.price;
                  return (
                    <Table.Cell
                      key={sides}
                      textAlign="end"
                      whiteSpace="nowrap"
                      color={price === undefined ? "fg.subtle" : "fg"}
                    >
                      {price === undefined ? "Not set" : formatMoney(price)}
                    </Table.Cell>
                  );
                })}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      )}
    </Panel>
  );
}

function RecentChanges({
  entries,
}: {
  entries: AuditLogQuery["auditLog"]["items"] | undefined;
}) {
  return (
    <Panel
      title="Recent changes"
      action={<ViewAll href="/audit">Audit log</ViewAll>}
    >
      {!entries ? (
        <Skeleton height="24" />
      ) : entries.length === 0 ? (
        <Text color="fg.muted" fontSize="sm">
          Nothing has changed yet.
        </Text>
      ) : (
        <Stack gap="3">
          {entries.map((entry) => (
            <HStack key={entry.id} gap="3" alignItems="flex-start">
              <Box
                width="2"
                height="2"
                marginTop="1.5"
                borderRadius="full"
                background="brand.solid"
                flexShrink={0}
              />
              <Stack gap="0" minWidth="0">
                <Text fontSize="sm" fontWeight="medium">
                  {ACTION_LABELS[entry.action]}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                  {actorLabel(entry.actorName)} ·{" "}
                  {formatTime(entry.createdAt)}
                </Text>
              </Stack>
            </HStack>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

/** Most low sizes and colours listed; the rest are counted. */
const LOW_STOCK_SHOWN = 6;

/** Sizes and colours at or below their low-stock level, emptiest first. */
function LowStock({ variants }: { variants: Variant[] | undefined }) {
  return (
    <Panel
      title="Low stock"
      action={<ViewAll href="/stock">Stock levels</ViewAll>}
    >
      {!variants ? (
        <Skeleton height="24" />
      ) : variants.length === 0 ? (
        <Text color="fg.muted" fontSize="sm">
          Every size and colour is above its low-stock level.
        </Text>
      ) : (
        <Stack gap="2">
          {variants.slice(0, LOW_STOCK_SHOWN).map((variant) => (
            <Flex
              key={variant.id}
              justifyContent="space-between"
              alignItems="center"
              gap="3"
              data-testid="low-stock-row"
            >
              <Text fontSize="sm" truncate>
                {variantLabel(variant)}
              </Text>
              <Badge
                size="sm"
                variant="subtle"
                flexShrink={0}
                colorPalette={stockLevel(variant) === "out" ? "red" : "orange"}
              >
                {stockLevel(variant) === "out"
                  ? "Out"
                  : `${variant.available} left`}
              </Badge>
            </Flex>
          ))}
          {variants.length > LOW_STOCK_SHOWN && (
            <Text fontSize="xs" color="fg.muted">
              and {variants.length - LOW_STOCK_SHOWN} more
            </Text>
          )}
        </Stack>
      )}
    </Panel>
  );
}

/** How many active people hold each role. */
function Team({ users }: { users: StaffQuery["users"] | undefined }) {
  return (
    <Panel title="Team" action={<ViewAll href="/staff">Staff</ViewAll>}>
      {!users ? (
        <Skeleton height="24" />
      ) : (
        <Stack gap="2">
          {ROLES.map((role) => {
            const count = users.filter(
              (user) => user.active && user.role === role,
            ).length;
            return (
              <Flex key={role} justifyContent="space-between" fontSize="sm">
                <Text color="fg.muted">{ROLE_LABELS[role]}</Text>
                <Text fontWeight="semibold">{count}</Text>
              </Flex>
            );
          })}
        </Stack>
      )}
    </Panel>
  );
}
