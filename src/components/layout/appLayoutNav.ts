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
  { to: '/dashboard', icon: Home, label: 'Beranda' },
  { to: '/face-scan', icon: ScanFace, label: 'Scan Wajah' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Scan Komposisi' },
  { to: '/scan-history', icon: CalendarDays, label: 'Riwayat Scan' },
]

export const navOtherItems: AppNavItem[] = [
  { to: '/chatbot', icon: MessageCircle, label: 'Skinsistant AI', badge: 'AI' },
  { to: '/missions', icon: HeartPulse, label: 'Misi Glow' },
  { to: '/paket', icon: ShieldCheck, label: 'Paket Akses' },
  { to: '/faq', icon: CircleHelp, label: 'Bantuan & FAQ' },
]

export const mobileBottomNavItems: AppNavItem[] = [
  { to: '/dashboard', icon: Home, label: 'Beranda' },
  { to: '/ingredient-scan', icon: FlaskConical, label: 'Komposisi' },
  { to: '/face-scan', icon: ScanFace, label: 'Scan Wajah', isCenterFab: true },
  { to: '/chatbot', icon: MessageCircle, label: 'Skinsistant' },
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

export function getPageContextTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Beranda'
  if (pathname.startsWith('/face-scan')) return 'Face Scanner'
  if (pathname.startsWith('/ingredient-scan')) return 'Ingredient Scanner'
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
  return 'Beranda'
}
