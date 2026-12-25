import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { mobileBottomNavItems, shouldShowMobileBottomNav } from './appLayoutNav'

interface ConsumerBottomNavProps {
  pathname: string
  isImmersive?: boolean
  hideFromSlot?: boolean
  onOpenScanPicker: () => void
}

export default function ConsumerBottomNav({
  pathname,
  isImmersive = false,
  hideFromSlot = false,
  onOpenScanPicker,
}: ConsumerBottomNavProps) {
  if (!shouldShowMobileBottomNav(pathname, isImmersive, hideFromSlot)) {
    return null
  }

  return (
    <nav
      aria-label="Navigasi Bawah"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 items-end px-1">
        {mobileBottomNavItems.map(({ to, icon: Icon, label, isCenterFab }) => {
          if (isCenterFab) {
            return (
              <button
                key="scan-fab"
                type="button"
                onClick={onOpenScanPicker}
                aria-label="Pilih jenis pemindaian"
                className="flex min-h-[56px] flex-col items-center justify-end gap-0.5 pb-1.5 text-[11px] font-semibold text-primary outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring rounded-xl cursor-pointer"
              >
                <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 ring-4 ring-card transition-transform duration-150 active:scale-95">
                  <Icon className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                </span>
                <span className="leading-none">{label}</span>
              </button>
            )
          }

          const isActive =
            to === '/' || to === '/dashboard'
              ? pathname === to
              : pathname.startsWith(to)

          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/' || to === '/dashboard'}
              className={cn(
                'flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl',
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={isActive ? 2.4 : 1.9}
                aria-hidden="true"
              />
              <span className="leading-none">{label}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
