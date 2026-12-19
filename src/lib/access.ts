import type { Role } from '@/gql/graphql';
import { ROLES } from './roles';

/** The people who run the shop: they manage the catalogue and stock. */
export const MANAGERS = ['OWNER', 'MANAGER'] as const satisfies readonly Role[];

export function isManager(role: Role): boolean {
  const managers: readonly Role[] = MANAGERS;
  return managers.includes(role);
}

/** The roles that serve customers at the counter. Print operators only see names on their jobs. */
export const SERVES_CUSTOMERS = ['OWNER', 'MANAGER', 'CASHIER'] as const satisfies readonly Role[];

/** Only the Cashier takes money: sales, print orders and their payments, through a shift that opens by itself. */
export const TAKES_PAYMENT = ['CASHIER'] as const satisfies readonly Role[];

export function takesPayment(role: Role): boolean {
  const cashiers: readonly Role[] = TAKES_PAYMENT;
  return cashiers.includes(role);
}

/** The workshop: print operators and the people who run the shop. */
export const PRODUCES = ['OWNER', 'MANAGER', 'PRINT_OPERATOR'] as const satisfies readonly Role[];

/**
 * Which roles may open each page. Mirrors the backend's permissions, which still check every
 * request: this only keeps people away from pages whose data they could not load.
 */
export const PAGE_ROLES = {
  '/': ROLES,
  '/reports': MANAGERS,
  '/sell': TAKES_PAYMENT,
  '/sales': SERVES_CUSTOMERS,
  '/print-orders': SERVES_CUSTOMERS,
  '/print-orders/new': TAKES_PAYMENT,
  '/production': PRODUCES,
  '/shifts': MANAGERS,
  '/customers': SERVES_CUSTOMERS,
  '/staff': ['OWNER'],
  '/products': MANAGERS,
  '/pricing': MANAGERS,
  '/stock': ROLES,
  '/stock-history': MANAGERS,
  '/audit': ['OWNER'],
  '/settings': ROLES,
} as const satisfies Record<string, readonly Role[]>;

export type AppPath = keyof typeof PAGE_ROLES;

export function canOpen(role: Role, path: AppPath): boolean {
  const allowed: readonly Role[] = PAGE_ROLES[path];
  return allowed.includes(role);
}
