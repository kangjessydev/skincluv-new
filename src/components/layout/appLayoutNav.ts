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
  type LucideIcon,
} from 'lucide-react'

export interface AppNavItem {
  to: string
  icon: LucideIcon
  label: string
  badge?: string
  isCenterFab?: boolean
}

export const navMainItems: AppNavItem[] = [
  { to: '/chatbot', icon: MessageCircle, label: 'Skinsistant AI', badge: 'AI' },
  { to: '/dashboard', icon: Home, label: 'Ringkasan Kulit' },
  { to: '/face-scan', icon: ScanFace, label: 'Skin Assessment' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Analisis Komposisi' },
]

export const navOtherItems: AppNavItem[] = [
  { to: '/scan-history', icon: CalendarDays, label: 'Riwayat Scan' },
  { to: '/missions', icon: HeartPulse, label: 'Misi Glow' },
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
  { to: '/dashboard', icon: Home, label: 'Ringkasan Kulit' },
  { to: '/face-scan', icon: ScanFace, label: 'Skin Assessment' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Analisis Komposisi' },
  { to: '/scan-history', icon: CalendarDays, label: 'Riwayat Scan' },
  { to: '/missions', icon: HeartPulse, label: 'Misi Glow' },
]

export const mobileBottomNavItems: AppNavItem[] = [
  { to: '/dashboard', icon: Home, label: 'Ringkasan' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Komposisi' },
  { to: '/chatbot', icon: MessageCircle, label: 'Skinsistant', isCenterFab: true },
  { to: '/face-scan', icon: ScanFace, label: 'Wajah AI' },
  { to: '/profile', icon: User, label: 'Profil' },
]

const SUBPAGE_PREFIXES = [
  '/profile/skin',
  '/profile/billing',
  '/privacy-center',
  '/notifications',
  '/transactions',
  '/coin-history',
  '/checkout',
  '/payment-success',
]

export function isSubpagePath(pathname: string): boolean {
  return SUBPAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

/**
 * Mobile-First Navigation Rule (ADR 003):
 * Tampilkan ConsumerBottomNav 5-tab ramah jempol di layar jelajah & alat utama.
 * Sembunyikan HANYA pada /chatbot, /chatbot/:sessionId, subpages, dan mode isImmersive.
 */
export function shouldShowMobileBottomNav(pathname: string, isImmersive = false): boolean {
  if (isImmersive) return false
  if (pathname === '/chatbot' || pathname.startsWith('/chatbot/')) return false
  if (isSubpagePath(pathname)) return false
  return true
}

export function getPageContextTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Ringkasan Kulit'
  if (pathname.startsWith('/face-scan')) return 'Skin Assessment'
  if (pathname.startsWith('/ingredient-scan')) return 'Analisis Komposisi'
  if (pathname.startsWith('/scan-history')) return 'Riwayat Scan'
  if (pathname.startsWith('/chatbot')) return 'Skinsistant AI'
  if (pathname.startsWith('/missions')) return 'Misi Glow'
  if (pathname.startsWith('/paket') || pathname.startsWith('/pricing')) return 'Paket Akses'
  if (pathname.startsWith('/checkout')) return 'Checkout Pembayaran'
  if (pathname.startsWith('/payment-success')) return 'Status Pembayaran'
  if (pathname.startsWith('/transactions')) return 'Riwayat Tagihan'
  if (pathname.startsWith('/coin-history')) return 'Riwayat AI Credits'
  if (pathname.startsWith('/profile/skin')) return 'Profil Kondisi Kulit'
  if (pathname.startsWith('/profile/billing')) return 'Paket & Langganan'
  if (pathname.startsWith('/profile')) return 'Profil Saya'
  if (pathname.startsWith('/privacy-center')) return 'Pusat Privasi & Data'
  if (pathname.startsWith('/notifications')) return 'Notifikasi'
  if (pathname.startsWith('/faq')) return 'Pusat Bantuan'
  return 'Skinsistant AI'
}
