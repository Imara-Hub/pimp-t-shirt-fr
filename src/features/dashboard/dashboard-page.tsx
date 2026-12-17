"use client";

import { useQuery } from "@apollo/client/react";
import {
  Badge,
  Box,
  Card,
  Flex,
  Grid,
  Heading,
  HStack,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react";
import {
  ArrowRight,
  CircleCheck,
  Circle,
  Palette,
  Printer,
  Shirt,
  Zap,
  type LucideIcon,
} from "lucide-react";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { ErrorAlert } from "@/components/error-alert";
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
import {
  greeting,
  marginPercent,
  PRINT_SLOT_COUNT,
  setupSteps,
} from "./summary";

/** What each role needs at a glance: prices for everyone; setup, recent changes and the team for the people who run the shop. */
export function DashboardPage() {
  const me = useQuery(MeDocument).data?.me;
  const role = me?.role;
  const isOwner = role === "OWNER";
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
    audit.error;
  const productList = products.data?.products;
  const prices = pricing.data;
  // Cashiers and print operators get no side column, so the two tables share the width instead.
  const hasSideColumn = isManager(role);

  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading size={{ base: "2xl", md: "3xl" }} letterSpacing="tight">
          {greeting(new Date())}, {me.name.split(" ")[0]}
        </Heading>
        <Text color="fg.muted">Here is how the shop is set up today.</Text>
      </Stack>

      <ErrorAlert
        message={error ? readGraphQLError(error).message : null}
        borderRadius="xl"
      />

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

      <Grid
        templateColumns={{
          base: "1fr",
          xl: hasSideColumn ? "2fr 1fr" : "1fr 1fr",
        }}
        gap="6"
        alignItems="start"
      >
        {hasSideColumn ? (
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
        {hasSideColumn && (
          <Stack gap="6" minWidth="0">
            <LowStock variants={lowStock.data?.lowStock} />
            {/* Waits for the staff list too, so "Add your staff" never shows as not done while it loads. */}
            {productList && prices && (!isOwner || staff.data) && (
              <SetupChecklist
                role={role}
                products={productList}
                pricing={prices}
                staffCount={
                  staff.data?.users.filter((user) => user.active).length ?? null
                }
              />
            )}
            {isOwner && <RecentChanges entries={audit.data?.auditLog.items} />}
            {isOwner && <Team users={staff.data?.users} />}
          </Stack>
        )}
      </Grid>
    </Stack>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card.Root borderRadius="2xl" borderColor="border.muted" boxShadow="xs">
      <Card.Header
        flexDirection="row"
        alignItems="center"
        justifyContent="space-between"
        paddingBottom="3"
      >
        <Heading size="md">{title}</Heading>
        {action}
      </Card.Header>
      <Card.Body paddingTop="0">{children}</Card.Body>
    </Card.Root>
  );
}

function ViewAll({
  href,
  children,
}: {
  href: "/products" | "/pricing" | "/stock" | "/audit" | "/staff";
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

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: string | undefined | false;
  hint: string;
}) {
  return (
    <Stack
      gap="3"
      padding={{ base: "4", md: "5" }}
      borderRadius="2xl"
      background="bg"
      borderWidth="1px"
      borderColor="border.muted"
      boxShadow="xs"
    >
      <Flex
        width="9"
        height="9"
        alignItems="center"
        justifyContent="center"
        borderRadius="lg"
        background="brand.subtle"
        color="brand.solid"
      >
        <Icon size={18} />
      </Flex>
      <Stack gap="0.5">
        <Text fontSize="sm" color="fg.muted">
          {label}
        </Text>
        {value ? (
          <Text
            fontSize={{ base: "xl", md: "2xl" }}
            fontWeight="bold"
            letterSpacing="tight"
            data-testid={`stat-${label}`}
          >
            {value}
          </Text>
        ) : (
          <Skeleton height="8" width="24" />
        )}
        <Text fontSize="xs" color="fg.subtle">
          {hint}
        </Text>
      </Stack>
    </Stack>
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

/** What is still missing before the shop can sell. Gone once everything is done. */
function SetupChecklist({
  role,
  products,
  pricing,
  staffCount,
}: {
  role: Role;
  products: ProductsQuery["products"];
  pricing: PricingQuery;
  staffCount: number | null;
}) {
  const steps = setupSteps({
    role,
    productCount: products.length,
    printPrices: pricing.printPrices,
    designFee: pricing.pricingSettings.designFee,
    rushFee: pricing.pricingSettings.rushFee,
    staffCount,
  });
  const done = steps.filter((step) => step.done).length;
  if (done === steps.length) return null;
  return (
    <Panel title="Finish setting up">
      <Stack gap="4">
        <Stack gap="1.5">
          <Text fontSize="sm" color="fg.muted">
            {done} of {steps.length} done
          </Text>
          <Progress.Root
            value={(done / steps.length) * 100}
            size="sm"
            borderRadius="full"
          >
            <Progress.Track borderRadius="full">
              <Progress.Range />
            </Progress.Track>
          </Progress.Root>
        </Stack>
        <Stack gap="1">
          {steps.map((step) => (
            <NextLink key={step.label} href={step.href}>
              <HStack
                gap="3"
                paddingX="2"
                paddingY="2"
                borderRadius="lg"
                _hover={{ background: "bg.muted" }}
                color={step.done ? "fg.subtle" : "fg"}
                data-testid="setup-step"
                data-done={step.done}
              >
                <Box
                  color={step.done ? "green.500" : "fg.subtle"}
                  flexShrink={0}
                >
                  {step.done ? <CircleCheck size={18} /> : <Circle size={18} />}
                </Box>
                <Text
                  fontSize="sm"
                  flex="1"
                  textDecoration={step.done ? "line-through" : "none"}
                >
                  {step.label}
                </Text>
                {!step.done && <ArrowRight size={14} />}
              </HStack>
            </NextLink>
          ))}
        </Stack>
      </Stack>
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
