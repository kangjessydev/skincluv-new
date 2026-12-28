// src/components/layout/appLayoutNav.ts
// Konfigurasi navigasi, judul konteks & helper sub-halaman Skincluv Sintesis.

import {
  CircleHelp,
  Crown,
  FileSearch,
  LayoutGrid,
  User,
  type LucideIcon,
} from 'lucide-react'

export interface AppNavItem {
  to: string
  icon: LucideIcon
  label: string
  badge?: string
}

export const STAFF_ROLES: readonly string[] = [
  'super_admin',
  'tech_lead',
  'business_lead',
  'support_agent',
  'clinical_reviewer',
  'admin',
]

export function hasStaffRole(isAdmin: boolean, userRoles: string[]): boolean {
  return isAdmin || userRoles.some((role) => STAFF_ROLES.includes(role))
}

export const consumerNavItems: AppNavItem[] = [
  { to: '/dashboard', icon: LayoutGrid, label: 'Workspace Brand' },
  { to: '/', icon: FileSearch, label: 'Cek Skrip & INCI' },
  { to: '/paket', icon: Crown, label: 'Paket Akses' },
  { to: '/faq', icon: CircleHelp, label: 'Bantuan & FAQ' },
]

export const mobileBottomNavItems: AppNavItem[] = [
  { to: '/dashboard', icon: LayoutGrid, label: 'Workspace' },
  { to: '/', icon: FileSearch, label: 'Cek Skrip' },
  { to: '/paket', icon: Crown, label: 'Paket' },
  { to: '/profile', icon: User, label: 'Akun' },
]

const SUBPAGE_PREFIXES = [
  '/profile/billing',
  '/privacy-center',
  '/checkout',
  '/payment-success',
]

export function isSubpagePath(pathname: string): boolean {
  return SUBPAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

export function shouldShowMobileBottomNav(
  pathname: string,
  isImmersive = false,
  hideFromSlot = false
): boolean {
  if (isImmersive || hideFromSlot) return false
  if (isSubpagePath(pathname)) return false
  return true
}

export function getPageContextTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Workspace Brand'
  if (pathname.startsWith('/paket') || pathname.startsWith('/pricing')) return 'Paket Akses'
  if (pathname.startsWith('/checkout')) return 'Checkout Pembayaran'
  if (pathname.startsWith('/payment-success')) return 'Status Pembayaran'
  if (pathname.startsWith('/profile/billing')) return 'Paket & Tagihan'
  if (pathname.startsWith('/profile')) return 'Profil Saya'
  if (pathname.startsWith('/privacy-center')) return 'Pusat Privasi & Data'
  if (pathname.startsWith('/faq')) return 'Pusat Bantuan'
  return 'Skincluv Sintesis'
}
