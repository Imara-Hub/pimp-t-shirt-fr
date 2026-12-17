import type { AuditAction, AuditEntityType } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { ROLE_LABELS, ROLES } from '@/lib/roles';
import { PRODUCT_TYPE_LABELS, PRODUCT_TYPES } from '@/lib/validation/catalogue';

export const ACTION_LABELS: Record<AuditAction, string> = {
  USER_CREATED: 'Added staff',
  USER_UPDATED: 'Changed staff',
  USER_DEACTIVATED: 'Deactivated staff',
  USER_LOCKED: 'Locked after wrong PINs',
  PRODUCT_CREATED: 'Added product',
  PRODUCT_UPDATED: 'Changed product',
  PRINT_PRICE_SET: 'Set print price',
  PRICING_UPDATED: 'Changed fees',
  STOCK_RECEIVED: 'Received stock',
  STOCK_ADJUSTED: 'Corrected stock',
  STOCK_SPOILED: 'Wrote off spoiled stock',
  SALE_REFUNDED: 'Refunded sale',
  PRINT_ORDER_CANCELLED: 'Cancelled print order',
  MISPRINT_LOGGED: 'Logged misprint',
};

export const ENTITY_LABELS: Record<AuditEntityType, string> = {
  USER: 'Staff',
  PRODUCT: 'Products',
  PRINT_PRICE: 'Print prices',
  PRICING: 'Fees',
  VARIANT: 'Stock corrections',
  SALE: 'Refunds',
  PRINT_ORDER: 'Print orders',
};

const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  phone: 'Phone',
  role: 'Role',
  active: 'Active',
  pin: 'PIN',
  type: 'Type',
  code: 'Code',
  price: 'Price',
  cost: 'Cost',
  lowStockLevel: 'Low-stock level',
  designFee: 'Design fee',
  rushFee: 'Rush fee',
  number: 'Number',
  total: 'Total',
  refunded: 'Paid back',
  sku: 'SKU',
  quantity: 'Shirts',
  wasteCost: 'Cost lost',
};

const MONEY_FIELDS = new Set(['price', 'cost', 'designFee', 'rushFee', 'total', 'refunded', 'wasteCost']);

export function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

/** A stored change value as people read it: money as TZS, roles and types by name, true as Yes. */
export function displayValue(field: string, value: string | null | undefined): string {
  if (value == null) return '—';
  if (MONEY_FIELDS.has(field) && /^-?\d+$/.test(value)) return formatMoney(Number(value));
  const role = ROLES.find((r) => r === value);
  if (field === 'role' && role) return ROLE_LABELS[role];
  const type = PRODUCT_TYPES.find((t) => t === value);
  if (field === 'type' && type) return PRODUCT_TYPE_LABELS[type];
  if (value === 'true') return 'Yes';
  if (value === 'false') return 'No';
  return value;
}

/** Who made a change: the backend writes SYSTEM for changes no one made (like a lock after wrong PINs). */
export function actorLabel(actorName: string): string {
  return actorName === 'SYSTEM' ? 'System' : actorName;
}
