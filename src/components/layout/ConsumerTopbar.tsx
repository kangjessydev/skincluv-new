import type { ReactNode, RefObject } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, PanelLeft, PanelLeftOpen, Plus, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getPageContextTitle, isSubpagePath } from './appLayoutNav'

interface ConsumerTopbarProps {
  pathname: string
  slotTitle?: string
  slotRightActions?: ReactNode
  firstName: string
  userInitials: string
  isPro: boolean
  isChatIdle: boolean
  coinBalance: number
  isSidebarCollapsed: boolean
  isMobileDrawerOpen: boolean
  mobileMenuTriggerRef: RefObject<HTMLButtonElement | null>
  expandButtonRef: RefObject<HTMLButtonElement | null>
  onOpenMobileDrawer: () => void
  onExpandDesktopSidebar: () => void
  onCreateNewChat: () => void
}

export default function ConsumerTopbar({
  pathname,
  slotTitle,
  slotRightActions,
  firstName,
  userInitials,
  isPro,
  isChatIdle,
  coinBalance,
  isSidebarCollapsed,
  isMobileDrawerOpen,
  mobileMenuTriggerRef,
  expandButtonRef,
  onOpenMobileDrawer,
  onExpandDesktopSidebar,
  onCreateNewChat,
}: ConsumerTopbarProps) {
  const navigate = useNavigate()
  const isChatRoute = pathname === '/chatbot' || pathname.startsWith('/chatbot/')
  const isSubpage = isSubpagePath(pathname)
  const titleText = slotTitle || getPageContextTitle(pathname)
  const formattedCredits = coinBalance.toLocaleString('id-ID')
  const showGreetingIdentity = isChatRoute && isChatIdle

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-3 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        {isSubpage ? (
          <button
            type="button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden cursor-pointer"
            aria-label="Kembali ke halaman sebelumnya"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            ref={mobileMenuTriggerRef}
            type="button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden cursor-pointer"
            aria-label="Buka riwayat & menu Skincluv"
            aria-expanded={isMobileDrawerOpen}
            aria-controls="cluv-consumer-sidebar"
            onClick={onOpenMobileDrawer}
          >
            <PanelLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        {isSidebarCollapsed && (
          <div className="hidden items-center gap-1 lg:flex">
            <button
              ref={expandButtonRef}
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              aria-label="Buka panel samping"
              title="Buka panel samping"
              onClick={onExpandDesktopSidebar}
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              aria-label="Chat Baru"
              title="Chat Baru"
              onClick={onCreateNewChat}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {showGreetingIdentity ? (
          <div className="flex min-w-0 items-center gap-2 lg:hidden">
            <span
              aria-label={`Halo, ${firstName}`}
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full p-0.5',
                isPro ? 'bg-gold/30 ring-1 ring-gold/60' : 'bg-brand-soft ring-1 ring-brand-line'
              )}
            >
              <span className="flex h-full w-full items-center justify-center rounded-full bg-card text-[11px] font-extrabold text-primary">
                {userInitials}
              </span>
            </span>
            <span className="truncate font-display text-sm font-extrabold text-foreground">
              Skinsistant
            </span>
          </div>
        ) : null}

        {isChatRoute && !isChatIdle ? (
          <h1 className="truncate text-sm font-bold text-foreground sm:text-[15px]">
            {titleText}
          </h1>
        ) : (
          <span
            className={cn(
              'truncate text-sm font-bold text-foreground sm:text-[15px]',
              showGreetingIdentity && 'hidden lg:block'
            )}
          >
            {titleText}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {slotRightActions}

        <Link
          to="/paket"
          aria-label={`Saldo ${formattedCredits} Credits, buka Paket Akses`}
          title="Kelola AI Credits Anda"
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-primary/25 bg-brand-soft/80 px-2.5 py-1 text-xs font-bold text-primary tabular-nums transition-colors hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          <span>{formattedCredits}</span>
          <span className="h-3 w-px bg-primary/25" aria-hidden="true" />
          <span className="text-sm font-extrabold leading-none" aria-hidden="true">
            +
          </span>
        </Link>

        {isChatRoute && (
          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs transition-[background-color,transform] hover:bg-brand-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden cursor-pointer"
            aria-label="Chat Baru"
            title="Chat Baru"
            onClick={onCreateNewChat}
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  )
}
