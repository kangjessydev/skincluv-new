import {
  Activity,
  BarChart3,
  BookMarked,
  BookOpen,
  Cpu,
  CreditCard,
  FileText,
  Inbox,
  Layers,
  LayoutDashboard,
  Package,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { AdminPermissions } from '@/utils/adminPermissions'

export type AdminNavPermissionKey =
  | 'always'
  | 'users'
  | 'business'
  | 'config'
  | 'ai_hub'
  | 'governance'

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
  { to: '/admin/transactions', icon: CreditCard, label: 'Transaksi & Tagihan', permission: 'business' },
  { to: '/admin/products', icon: Package, label: 'Katalog Produk', permission: 'config' },
  { to: '/admin/models', icon: Cpu, label: 'Model & API Key', permission: 'config' },
]

export const ADVANCED_ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { to: '/admin/pricing', icon: Layers, label: 'Paket Akses & AI Credits', permission: 'business' },
  { to: '/admin/financials', icon: TrendingUp, label: 'Unit Economics AI', permission: 'business' },
  { to: '/admin/market-intelligence', icon: BarChart3, label: 'Tren & Riset Pasar', permission: 'business' },
  { to: '/admin/inbox', icon: Inbox, label: 'Kotak Masuk CS', permission: 'users' },
  { to: '/admin/prompts', icon: FileText, label: 'Prompt & Fitur AI', permission: 'config' },
  { to: '/admin/missions', icon: Target, label: 'Misi Glow', permission: 'config' },
  { to: '/admin/knowledge/handbook', icon: BookMarked, label: 'Buku Panduan Fitur', permission: 'ai_hub' },
  { to: '/admin/knowledge/ingredients', icon: BookOpen, label: 'Kamus Bahan AI', permission: 'ai_hub' },
  { to: '/admin/knowledge/formulas', icon: Sparkles, label: 'Formula & Cache', permission: 'ai_hub' },
  { to: '/admin/logs', icon: Activity, label: 'Log & Metrik AI', permission: 'ai_hub' },
  { to: '/admin/audit-logs', icon: ShieldCheck, label: 'Audit Log Tata Kelola', permission: 'governance' },
  { to: '/admin/system-health', icon: Server, label: 'Status & Kesehatan Sistem', permission: 'governance' },
]

const LEGACY_ADVANCED_PREFIXES = [
  '/admin/training/',
  '/admin/handbook',
  '/admin/knowledge-base',
  '/admin/product-formulas',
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
    case 'config':
      return perms.canSeeConfig
    case 'ai_hub':
      return perms.canSeeAiBrain
    case 'governance':
      return perms.isSuper
  }
}

export function filterAdminNavByPermissions(
  items: readonly AdminNavItem[],
  perms: AdminPermissions
): AdminNavItem[] {
  return items.filter((item) => hasNavPermission(item.permission, perms))
}

export function isAdvancedAdminRoute(pathname: string): boolean {
  if (LEGACY_ADVANCED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true
  }
  return ADVANCED_ADMIN_NAV_ITEMS.some(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`)
  )
}
