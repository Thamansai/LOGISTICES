import {
  AlertOctagon,
  BarChart3,
  Bell,
  Boxes,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import type { NavSectionId } from '../../types/logistics';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  breadcrumbGroup: string;
  icon: LucideIcon;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        breadcrumbGroup: 'Home',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: 'stock',
    label: 'Stock & Products',
    items: [
      {
        id: 'inventory',
        label: 'Total Stock',
        breadcrumbGroup: 'Stock & Products',
        icon: Boxes,
      },
      {
        id: 'products',
        label: 'Manage Products',
        breadcrumbGroup: 'Stock & Products',
        icon: Package,
      },
      {
        id: 'warranty',
        label: 'Warranties',
        breadcrumbGroup: 'Stock & Products',
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: 'operations',
    label: 'Sales & Purchases',
    items: [
      {
        id: 'sales',
        label: 'Sales & Income',
        breadcrumbGroup: 'Sales & Purchases',
        icon: TrendingUp,
      },
      {
        id: 'purchases',
        label: 'Purchases',
        breadcrumbGroup: 'Sales & Purchases',
        icon: ShoppingBag,
      },
      {
        id: 'vehicles',
        label: 'Vehicle Loading',
        breadcrumbGroup: 'Sales & Purchases',
        icon: Truck,
      },
      {
        id: 'returns',
        label: 'Returns & Damages',
        breadcrumbGroup: 'Sales & Purchases',
        icon: AlertOctagon,
      },
    ],
  },
  {
    id: 'system',
    label: 'Reports & Settings',
    items: [
      {
        id: 'reports',
        label: 'Reports',
        breadcrumbGroup: 'Reports & Settings',
        icon: BarChart3,
      },
      {
        id: 'notifications',
        label: 'Notifications',
        breadcrumbGroup: 'Reports & Settings',
        icon: Bell,
      },
      {
        id: 'settings',
        label: 'Settings',
        breadcrumbGroup: 'Reports & Settings',
        icon: Settings,
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItemConfig[] = NAV_GROUPS.flatMap((g) => g.items);

export function getNavItem(id: NavSectionId): NavItemConfig {
  return ALL_NAV_ITEMS.find((item) => item.id === id) ?? ALL_NAV_ITEMS[0];
}
