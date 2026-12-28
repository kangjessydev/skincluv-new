import { useState, type RefObject } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ChevronUp, PanelLeftClose, Sparkles } from 'lucide-react'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import type { SubscriptionBadgeMeta } from '@/utils/subscriptionHelpers'
import { consumerNavItems } from './appLayoutNav'
import { buildConsumerAccountItems } from './consumerSidebarItems'

interface ConsumerSidebarProps {
  isCollapsed: boolean
  isMobileDrawerOpen: boolean
  isMobileViewport: boolean
  collapseButtonRef: RefObject<HTMLButtonElement | null>
  fullUserName: string
  userInitials: string
  planBadge: SubscriptionBadgeMeta
  canAccessAdmin: boolean
  onToggleCollapse: () => void
  onCloseMobileDrawer: () => void
  onSignOut: () => void
}

export default function ConsumerSidebar({
  isCollapsed,
  isMobileDrawerOpen,
  isMobileViewport,
  collapseButtonRef,
  fullUserName,
  userInitials,
  planBadge,
  canAccessAdmin,
  onToggleCollapse,
  onCloseMobileDrawer,
  onSignOut,
}: ConsumerSidebarProps) {
  const navigate = useNavigate()
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)

  const closeAll = () => {
    setIsAccountMenuOpen(false)
    onCloseMobileDrawer()
  }

  const accountItems = buildConsumerAccountItems({
    canAccessAdmin,
    onNavigatePath: (path) => {
      closeAll()
      navigate(path)
    },
    onCloseMenu: closeAll,
    onSignOut,
  })

  const renderContent = (mode: 'desktop' | 'mobile') => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border/60 px-3.5">
        <Link
          to="/dashboard"
          onClick={closeAll}
          className="inline-flex items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Sparkles className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
            skincluv<span className="text-primary">.</span>
          </span>
        </Link>

        {mode === 'desktop' && (
          <button
            ref={collapseButtonRef}
            type="button"
            onClick={onToggleCollapse}
            aria-label="Sembunyikan panel samping"
            title="Sembunyikan panel samping"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 overscroll-contain">
        <nav aria-label="Menu Utama Skincluv Sintesis" className="space-y-1">
          <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Skincluv Sintesis
          </p>
          {consumerNavItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/' || to === '/dashboard'}
              onClick={closeAll}
              className={({ isActive }) =>
                cn(
                  'flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'bg-brand-soft text-primary'
                    : 'text-sidebar-foreground hover:bg-muted/80 hover:text-foreground'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="shrink-0 border-t border-sidebar-border px-3 py-3">
        <DropdownMenuRoot open={isAccountMenuOpen} onOpenChange={setIsAccountMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Menu Akun: ${fullUserName}`}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border/80 bg-card px-2.5 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                  planBadge.isHighlight
                    ? 'bg-gold-soft text-gold ring-1 ring-gold/40'
                    : 'bg-brand-soft text-primary ring-1 ring-brand-line'
                )}
              >
                {userInitials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-foreground">
                  {fullUserName}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                      planBadge.isHighlight
                        ? 'bg-gold-soft text-gold'
                        : planBadge.isPaid
                          ? 'bg-brand-soft text-primary'
                          : 'bg-secondary text-secondary-foreground'
                    )}
                  >
                    {planBadge.shortLabel}
                  </span>
                  <span>{planBadge.statusLabel}</span>
                </span>
              </span>
              <ChevronUp
                className={cn(
                  'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150',
                  isAccountMenuOpen && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-[240px]">
            {accountItems.map((entry) =>
              entry.type === 'separator' ? (
                <DropdownMenuSeparator key={entry.id} />
              ) : entry.type === 'label' ? (
                <DropdownMenuLabel key={entry.id}>{entry.label}</DropdownMenuLabel>
              ) : (
                <DropdownMenuItem
                  key={entry.id}
                  destructive={entry.danger}
                  disabled={entry.disabled}
                  onSelect={entry.onSelect}
                >
                  {entry.icon}
                  <span className="flex-1">{entry.label}</span>
                </DropdownMenuItem>
              )
            )}
          </DropdownMenuContent>
        </DropdownMenuRoot>
      </div>
    </div>
  )

  return (
    <>
      {!isCollapsed && (
        <aside
          id="consumer-sidebar"
          aria-label="Menu navigasi Skincluv"
          className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex"
        >
          {renderContent('desktop')}
        </aside>
      )}

      {isMobileViewport && (
        <Sheet
          open={isMobileDrawerOpen}
          onOpenChange={(open) => {
            if (!open) onCloseMobileDrawer()
          }}
        >
          <SheetContent side="left" aria-label="Menu navigasi Skincluv" className="p-0">
            <SheetTitle className="sr-only">Menu navigasi Skincluv</SheetTitle>
            {renderContent('mobile')}
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}
