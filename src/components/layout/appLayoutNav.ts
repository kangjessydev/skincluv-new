// src/components/layout/appLayoutNav.ts
// Konfigurasi navigasi, judul konteks & helper sub-halaman untuk AppLayout

import {
  FlaskConical,
  MessageCircle,
  ShieldCheck,
  HeartPulse,
  CircleHelp,
  Home,
  ScanFace,
  CalendarDays,
  User,
  FileSearch,
  LayoutGrid,
  type LucideIcon,
} from 'lucide-react'
import { ENABLE_FACE_SCAN, ENABLE_MISSIONS } from '@/config/featureFlags'

export interface AppNavItem {
  to: string
  icon: LucideIcon
  label: string
  badge?: string
  isCenterFab?: boolean
}

export const navMainItems: AppNavItem[] = [
  { to: '/', icon: FileSearch, label: 'Cek Skrip' },
  { to: '/chatbot', icon: MessageCircle, label: 'Skinsistant AI', badge: 'AI' },
  { to: '/dashboard', icon: LayoutGrid, label: 'Workspace' },
  ...(ENABLE_FACE_SCAN ? [{ to: '/face-scan', icon: ScanFace, label: 'Skin Assessment' }] : []),
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Cek Bahan' },
]

export const navOtherItems: AppNavItem[] = [
  { to: '/scan-history', icon: CalendarDays, label: 'Riwayat Scan' },
  ...(ENABLE_MISSIONS ? [{ to: '/missions', icon: HeartPulse, label: 'Aktivitas Harian' }] : []),
  { to: '/paket', icon: ShieldCheck, label: 'Paket Akses' },
  { to: '/faq', icon: CircleHelp, label: 'Bantuan & FAQ' },
]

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

export const chatWorkspaceTools: AppNavItem[] = [
  { to: '/dashboard', icon: Home, label: 'Workspace' },
  ...(ENABLE_FACE_SCAN ? [{ to: '/face-scan', icon: ScanFace, label: 'Skin Assessment' }] : []),
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Cek Bahan' },
  { to: '/scan-history', icon: CalendarDays, label: 'Riwayat Scan' },
  ...(ENABLE_MISSIONS ? [{ to: '/missions', icon: HeartPulse, label: 'Aktivitas Harian' }] : []),
]

export const mobileBottomNavItems: AppNavItem[] = [
  { to: '/', icon: FileSearch, label: 'Cek Skrip' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Cek Bahan' },
  { to: '/dashboard', icon: LayoutGrid, label: 'Workspace' },
  { to: '/profile', icon: User, label: 'Akun' },
]

const SUBPAGE_PREFIXES = [
  '/profile/skin',
  '/profile/billing',
  '/privacy-center',
  '/checkout',
  '/payment-success',
]

export function isSubpagePath(pathname: string): boolean {
  return SUBPAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

/**
 * Pola 1 Skinsistant-First Mobile Navigation Rule (ADR 004):
 * Tampilkan 5-tab Bottom Nav (dengan FAB Scan) pada layar jelajah & /chatbot idle.
 * Sembunyikan saat isImmersive, hideFromSlot (chat aktif/streaming/fokus composer), atau subpage.
 */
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
  if (pathname === '/dashboard') return 'Ringkasan Kulit'
  if (pathname.startsWith('/face-scan')) return 'Skin Assessment'
  if (pathname.startsWith('/ingredient-scan')) return 'Analisis Komposisi'
  if (pathname.startsWith('/scan-history')) return 'Riwayat Scan'
  if (pathname.startsWith('/chatbot')) return 'Skinsistant AI'
  if (pathname.startsWith('/missions')) return 'Aktivitas Harian'
  if (pathname.startsWith('/paket') || pathname.startsWith('/pricing')) return 'Paket Akses'
  if (pathname.startsWith('/checkout')) return 'Checkout Pembayaran'
  if (pathname.startsWith('/payment-success')) return 'Status Pembayaran'
  if (pathname.startsWith('/profile/skin')) return 'Profil Kondisi Kulit'
  if (pathname.startsWith('/profile/billing')) return 'Paket & Langganan'
  if (pathname.startsWith('/profile')) return 'Profil Saya'
  if (pathname.startsWith('/privacy-center')) return 'Pusat Privasi & Data'
  if (pathname.startsWith('/faq')) return 'Pusat Bantuan'
  return 'Skinsistant AI'
}
