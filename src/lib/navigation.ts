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

export interface NavItem {
  path: AppPath;
  label: string;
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
      { path: '/', label: 'Dashboard', icon: LayoutDashboard },
      { path: '/reports', label: 'Reports', icon: ChartColumn },
    ],
  },
  {
    label: 'Sales',
    items: [
      { path: '/sell', label: 'Sell', icon: ShoppingCart },
      { path: '/sales', label: 'Sales', icon: Receipt },
      { path: '/print-orders', label: 'Print orders', icon: Printer },
      { path: '/shift', label: 'My shift', icon: Clock },
      { path: '/shifts', label: 'Shifts', icon: CalendarClock },
      { path: '/customers', label: 'Customers', icon: Contact },
    ],
  },
  {
    label: 'Workshop',
    items: [{ path: '/production', label: 'Production', icon: Factory }],
  },
  {
    label: 'Catalogue',
    items: [
      { path: '/products', label: 'Products', icon: Shirt },
      { path: '/pricing', label: 'Print prices & fees', icon: Tags },
    ],
  },
  {
    label: 'Stock',
    items: [
      { path: '/stock', label: 'Stock levels', icon: Warehouse },
      { path: '/stock-history', label: 'Stock history', icon: ClipboardList },
    ],
  },
  {
    label: 'Admin',
    items: [
      { path: '/staff', label: 'Staff', icon: Users },
      { path: '/audit', label: 'Audit log', icon: History },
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
export function findPage(pathname: string): { group: string; item: NavItem } | null {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((candidate) => isActive(candidate.path, pathname));
    if (item) return { group: group.label, item };
  }
  return null;
}
