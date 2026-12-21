import { CircleHelp, Lock, LogOut, Receipt, ShieldCheck, User } from 'lucide-react'
import type { DropdownMenuEntry } from '@/components/ui'
import { getAdminPortalHref } from '@/utils/appSurface'

interface BuildAccountMenuParams {
  canAccessAdmin: boolean
  onNavigatePath: (path: string) => void
  onCloseMenu: () => void
  onSignOut: () => void
}

export function buildConsumerAccountItems({
  canAccessAdmin,
  onNavigatePath,
  onCloseMenu,
  onSignOut,
}: BuildAccountMenuParams): DropdownMenuEntry[] {
  const entries: DropdownMenuEntry[] = [
    {
      id: 'profile',
      label: 'Profil Saya',
      icon: <User className="h-4 w-4" aria-hidden="true" />,
      onSelect: () => onNavigatePath('/profile'),
    },
    {
      id: 'transactions',
      label: 'Riwayat Tagihan',
      icon: <Receipt className="h-4 w-4" aria-hidden="true" />,
      onSelect: () => onNavigatePath('/profile/billing?tab=tagihan'),
    },
    {
      id: 'privacy',
      label: 'Pusat Privasi UU PDP',
      icon: <Lock className="h-4 w-4" aria-hidden="true" />,
      onSelect: () => onNavigatePath('/privacy-center'),
    },
    {
      id: 'faq',
      label: 'Bantuan & FAQ',
      icon: <CircleHelp className="h-4 w-4" aria-hidden="true" />,
      onSelect: () => onNavigatePath('/faq'),
    },
  ]

  if (canAccessAdmin) {
    entries.push({
      id: 'admin',
      label: 'Admin Control Center',
      icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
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
      icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
      danger: true,
      onSelect: () => {
        onCloseMenu()
        onSignOut()
      },
    }
  )

  return entries
}
