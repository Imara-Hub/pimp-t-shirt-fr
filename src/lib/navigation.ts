import {
  ChartColumn,
  CalendarClock,
  ClipboardList,
  Clock,
  Contact,
  Factory,
  History,
  LayoutDashboard,
  Printer,
  Receipt,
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

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { path: '/', label: 'nav.dashboard', icon: LayoutDashboard },
      { path: '/reports', label: 'nav.reports', icon: ChartColumn },
    ],
  },
  {
    label: 'Sales',
    items: [
      { path: '/sell', label: 'nav.sell', icon: ShoppingCart },
      { path: '/sales', label: 'nav.sales', icon: Receipt },
      { path: '/print-orders', label: 'nav.printOrders', icon: Printer },
      { path: '/shift', label: 'nav.myShift', icon: Clock },
      { path: '/shifts', label: 'nav.shifts', icon: CalendarClock },
      { path: '/customers', label: 'nav.customers', icon: Contact },
    ],
  },
  {
    label: 'Workshop',
    items: [{ path: '/production', label: 'nav.production', icon: Factory }],
  },
  {
    label: 'Catalogue',
    items: [
      { path: '/products', label: 'nav.products', icon: Shirt },
      { path: '/pricing', label: 'nav.pricing', icon: Tags },
    ],
  },
  {
    label: 'Stock',
    items: [
      { path: '/stock', label: 'nav.stock', icon: Warehouse },
      { path: '/stock-history', label: 'nav.stockHistory', icon: ClipboardList },
    ],
  },
  {
    label: 'Admin',
    items: [
      { path: '/staff', label: 'nav.staff', icon: Users },
      { path: '/audit', label: 'nav.activity', icon: History },
    ],
  },
];

/** The menu for one role: only the pages it may open, and no empty groups. */
export function navGroupsFor(role: Role): NavGroup[] {
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => canOpen(role, item.path)) })).filter(
    (group) => group.items.length > 0,
  );
}

/** The page itself or one under it: /stock is active on /stock/x, not on /stock-history. */
export function isActive(path: AppPath, pathname: string): boolean {
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);
}

/** The group and page for the current address, for the top bar. */
export function findPage(pathname: string): NavItem | null {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((candidate) => isActive(candidate.path, pathname));
    if (item) return item;
  }
  return null;
}
