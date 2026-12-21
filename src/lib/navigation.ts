import {
  ChartColumn,
  CalendarClock,
  ClipboardList,
  Contact,
  Factory,
  History,
  LayoutDashboard,
  Printer,
  Receipt,
  Settings,
  Shirt,
  ShoppingCart,
  Tags,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/gql/graphql';
import { canOpen, type AppPath } from './access';
import type { MessageKey } from './i18n/en';

export interface NavItem {
  path: AppPath;
  /** Shown through t(), in the chosen language. */
  label: MessageKey;
  icon: LucideIcon;
}

/** The menu, top to bottom. */
const NAV_ITEMS: NavItem[] = [
  { path: '/', label: 'nav.dashboard', icon: LayoutDashboard },
  { path: '/reports', label: 'nav.reports', icon: ChartColumn },
  { path: '/sell', label: 'nav.sell', icon: ShoppingCart },
  { path: '/sales', label: 'nav.sales', icon: Receipt },
  { path: '/print-orders', label: 'nav.printOrders', icon: Printer },
  { path: '/shifts', label: 'nav.shifts', icon: CalendarClock },
  { path: '/customers', label: 'nav.customers', icon: Contact },
  { path: '/production', label: 'nav.production', icon: Factory },
  { path: '/products', label: 'nav.products', icon: Shirt },
  { path: '/pricing', label: 'nav.pricing', icon: Tags },
  { path: '/stock', label: 'nav.stock', icon: Warehouse },
  { path: '/stock-history', label: 'nav.stockHistory', icon: ClipboardList },
  { path: '/staff', label: 'nav.staff', icon: Users },
  { path: '/audit', label: 'nav.activity', icon: History },
  { path: '/settings', label: 'nav.settings', icon: Settings },
];

/** The menu for one role: only the pages it may open. */
export function navItemsFor(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => canOpen(role, item.path));
}

/** The page itself or one under it: /stock is active on /stock/x, not on /stock-history. */
export function isActive(path: AppPath, pathname: string): boolean {
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}

/** The page for the current address, for the top bar. */
export function findPage(pathname: string): NavItem | null {
  return NAV_ITEMS.find((item) => isActive(item.path, pathname)) ?? null;
}
