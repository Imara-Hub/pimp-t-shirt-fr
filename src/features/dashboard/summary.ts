import type { PrintSize, Role } from '@/gql/graphql';
import { SHOP_TIME_ZONE } from '@/lib/time';
import { PRINT_SIDES, PRINT_SIZES } from '@/lib/validation/catalogue';

const hourFormat = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: SHOP_TIME_ZONE });

/** "Good morning" and so on, by the time in Tanzania. */
export function greeting(now: Date): string {
  const hour = Number(hourFormat.format(now));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Every print price there can be: each size, one side and front-and-back. */
export const PRINT_SLOT_COUNT = PRINT_SIZES.length * PRINT_SIDES.length;

/** Profit on one sale as a share of the price, rounded: 15,000 sold, 9,000 cost → 40. */
export function marginPercent(price: number, cost: number): number | null {
  if (price <= 0) return null;
  return Math.round(((price - cost) / price) * 100);
}

export interface SetupStep {
  label: string;
  done: boolean;
  href: '/products' | '/pricing' | '/staff';
}

interface SetupInput {
  role: Role;
  productCount: number;
  printPrices: { printSize: PrintSize; sides: number }[];
  designFee: number;
  rushFee: number;
  /** Everyone who can log in, the Owner included. Only the Owner can see this. */
  staffCount: number | null;
}

/** What still has to be filled in before the shop can sell. Staff is the Owner's job only. */
export function setupSteps({ role, productCount, printPrices, designFee, rushFee, staffCount }: SetupInput): SetupStep[] {
  const steps: SetupStep[] = [
    { label: 'Add your first t-shirt', done: productCount > 0, href: '/products' },
    { label: `Set all ${PRINT_SLOT_COUNT} print prices`, done: printPrices.length >= PRINT_SLOT_COUNT, href: '/pricing' },
    { label: 'Set the design fee', done: designFee > 0, href: '/pricing' },
    { label: 'Set the rush fee', done: rushFee > 0, href: '/pricing' },
  ];
  if (role === 'OWNER') steps.push({ label: 'Add your staff', done: (staffCount ?? 0) > 1, href: '/staff' });
  return steps;
}
