import type { ReactNode, RefObject } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Crown, PanelLeft, PanelLeftOpen, Sparkles, Store } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SubscriptionBadgeMeta } from '@/utils/subscriptionHelpers'
import { getPageContextTitle, isSubpagePath } from './appLayoutNav'

interface ConsumerTopbarProps {
  pathname: string
  slotTitle?: string
  slotRightActions?: ReactNode
  planBadge: SubscriptionBadgeMeta
  isSidebarCollapsed: boolean
  isMobileDrawerOpen: boolean
  mobileMenuTriggerRef: RefObject<HTMLButtonElement | null>
  expandButtonRef: RefObject<HTMLButtonElement | null>
  onOpenMobileDrawer: () => void
  onExpandDesktopSidebar: () => void
}

export default function ConsumerTopbar({
  pathname,
  slotTitle,
  slotRightActions,
  planBadge,
  isSidebarCollapsed,
  isMobileDrawerOpen,
  mobileMenuTriggerRef,
  expandButtonRef,
  onOpenMobileDrawer,
  onExpandDesktopSidebar,
}: ConsumerTopbarProps) {
  const navigate = useNavigate()
  const isSubpage = isSubpagePath(pathname)
  const titleText = slotTitle || getPageContextTitle(pathname)

  const PlanIcon =
    planBadge.tier === 'brand_suite'
      ? Store
      : planBadge.isPaid
        ? Crown
        : Sparkles

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-3 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        {isSubpage ? (
          <button
            type="button"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            aria-label="Kembali ke halaman sebelumnya"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            aria-label="Buka menu navigasi Skincluv"
            aria-expanded={isMobileDrawerOpen}
            aria-controls="consumer-sidebar"
            onClick={onOpenMobileDrawer}
          >
            <PanelLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        {isSidebarCollapsed && (
          <button
            ref={expandButtonRef}
            type="button"
            className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
            aria-label="Buka panel samping"
            title="Buka panel samping"
            onClick={onExpandDesktopSidebar}
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <span className="truncate text-sm font-bold text-foreground sm:text-[15px]">
          {titleText}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {slotRightActions}

        <Link
          to="/paket"
          aria-label={`Status paket ${planBadge.shortLabel} (${planBadge.statusLabel}), buka Paket Akses`}
          title={`Kelola Paket ${planBadge.fullLabel}`}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            planBadge.isHighlight
              ? 'border-gold-line bg-gold-soft text-gold hover:bg-gold-soft/80'
              : planBadge.isPaid
                ? 'border-primary/25 bg-brand-soft/80 text-primary hover:bg-brand-soft'
                : 'border-border bg-secondary/70 text-foreground hover:bg-secondary'
          )}
        >
          <PlanIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{planBadge.shortLabel}</span>
          <span className="hidden text-[11px] font-semibold opacity-80 sm:inline">
            · {planBadge.isPaid ? planBadge.statusLabel : 'Upgrade'}
          </span>
        </Link>
      </div>
    </header>
  )
}
