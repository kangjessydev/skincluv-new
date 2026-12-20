// src/components/layout/consumerSidebarItems.tsx
// Builder daftar DropdownMenu akun pada footer ConsumerSidebar.

import { Bell, CircleHelp, Lock, LogOut, Receipt, ShieldCheck, User } from 'lucide-react'
import type { DropdownMenuEntry } from '@/components/ui'
import { getAdminPortalHref } from '@/utils/appSurface'

interface BuildAccountMenuParams {
  unreadCount: number
  canAccessAdmin: boolean
  onNavigatePath: (path: string) => void
  onCloseMenu: () => void
  onSignOut: () => void
}

export function buildConsumerAccountItems({
  unreadCount,
  canAccessAdmin,
  onNavigatePath,
  onCloseMenu,
  onSignOut,
}: BuildAccountMenuParams): DropdownMenuEntry[] {
  const entries: DropdownMenuEntry[] = [
    {
      id: 'profile',
      label: 'Profil Saya',
      icon: <User size={15} aria-hidden="true" />,
      onSelect: () => onNavigatePath('/profile'),
    },
    {
      id: 'notifications',
      label: (
        <span className="cluv-consumer-menu-label-row">
          <span>Notifikasi</span>
          {unreadCount > 0 && (
            <span className="cluv-badge is-teal is-sm cluv-tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </span>
      ),
      icon: <Bell size={15} aria-hidden="true" />,
      onSelect: () => onNavigatePath('/notifications'),
    },
    {
      id: 'transactions',
      label: 'Riwayat Tagihan',
      icon: <Receipt size={15} aria-hidden="true" />,
      onSelect: () => onNavigatePath('/transactions'),
    },
    {
      id: 'privacy',
      label: 'Pusat Privasi UU PDP',
      icon: <Lock size={15} aria-hidden="true" />,
      onSelect: () => onNavigatePath('/privacy-center'),
    },
    {
      id: 'faq',
      label: 'Bantuan & FAQ',
      icon: <CircleHelp size={15} aria-hidden="true" />,
      onSelect: () => onNavigatePath('/faq'),
    },
  ]

  if (canAccessAdmin) {
    entries.push({
      id: 'admin',
      label: 'Admin Control Center',
      icon: <ShieldCheck size={15} aria-hidden="true" />,
      onSelect: () => {
        onCloseMenu()
        const { href, isExternal } = getAdminPortalHref()
        if (isExternal) {
          window.open(href, '_blank', 'noopener,noreferrer')
        } else {
          onNavigatePath(href)
        }
      },
    })
  }

  entries.push(
    { type: 'separator', id: 'sep-signout' },
    {
      id: 'signout',
      label: 'Keluar Akun',
      icon: <LogOut size={15} aria-hidden="true" />,
      danger: true,
      onSelect: () => {
        onCloseMenu()
        onSignOut()
      },
    }
  )

  return entries
}
