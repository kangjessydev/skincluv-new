import {
  CreditCard,
  LayoutDashboard,
  Package,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { AdminPermissions } from '@/utils/adminPermissions'

export type AdminNavPermissionKey =
  | 'always'
  | 'users'
  | 'business'
  | 'config_or_ai_hub'
  | 'config_or_users'

export interface AdminNavItem {
  to: string
  icon: LucideIcon
  label: string
  end?: boolean
  permission: AdminNavPermissionKey
}

export const CORE_ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { to: '/admin', icon: LayoutDashboard, label: 'Ringkasan', end: true, permission: 'always' },
  { to: '/admin/users', icon: Users, label: 'Pengguna', permission: 'users' },
  {
    to: '/admin/transactions',
    icon: CreditCard,
    label: 'Transaksi & Paket',
    permission: 'business',
  },
  {
    to: '/admin/products',
    icon: Package,
    label: 'Katalog Produk',
    permission: 'config_or_ai_hub',
  },
  {
    to: '/admin/settings',
    icon: Settings,
    label: 'Pengaturan AI & Pesan CS',
    permission: 'config_or_users',
  },
]

export function hasNavPermission(
  permission: AdminNavPermissionKey,
  perms: AdminPermissions
): boolean {
  switch (permission) {
    case 'always':
      return true
    case 'users':
      return perms.canSeeUsers
    case 'business':
      return perms.canSeeBusiness
    case 'config_or_ai_hub':
      return perms.canSeeConfig || perms.canSeeAiBrain
    case 'config_or_users':
      return perms.canSeeConfig || perms.canSeeUsers
  }
}

export function filterAdminNavByPermissions(
  items: readonly AdminNavItem[],
  perms: AdminPermissions
): AdminNavItem[] {
  return items.filter((item) => hasNavPermission(item.permission, perms))
}

export function resolveAllowedAdminTab<T extends string>(
  requested: string | null,
  allowedTabs: readonly T[],
  fallback: T
): T {
  if (requested && (allowedTabs as readonly string[]).includes(requested)) {
    return requested as T
  }
  return fallback
}
