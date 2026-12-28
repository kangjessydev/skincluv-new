import {
  CreditCard,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { AdminPermissions } from '@/utils/adminPermissions'

export type AdminNavPermissionKey =
  | 'always'
  | 'users'
  | 'widgets'
  | 'ai_hub'
  | 'operations'

export interface AdminNavItem {
  to: string
  icon: LucideIcon
  label: string
  end?: boolean
  permission: AdminNavPermissionKey
}

export const CORE_ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { to: '/admin', icon: LayoutDashboard, label: 'Beranda', end: true, permission: 'always' },
  {
    to: '/admin/billing',
    icon: CreditCard,
    label: 'Pelanggan & Tagihan',
    permission: 'users',
  },
  {
    to: '/admin/widgets',
    icon: LayoutGrid,
    label: 'Widget Brand',
    permission: 'widgets',
  },
  {
    to: '/admin/compliance',
    icon: ShieldCheck,
    label: 'Kepatuhan & Bahan',
    permission: 'ai_hub',
  },
  {
    to: '/admin/operations',
    icon: Inbox,
    label: 'Pesan CS & Sistem',
    permission: 'operations',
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
    case 'widgets':
      return perms.canSeeConfig || perms.canSeeBusiness
    case 'ai_hub':
      return perms.canSeeAiBrain
    case 'operations':
      return perms.canSeeUsers || perms.canSeeConfig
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
