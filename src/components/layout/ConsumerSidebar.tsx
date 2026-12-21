import { useState, type MouseEvent as ReactMouseEvent, type RefObject } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ChevronUp, Crown, MessageSquare, PanelLeftClose, Plus, Sparkles, Trash2 } from 'lucide-react'
import {
  Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger, Sheet, SheetContent, SheetTitle,
} from '@/components/ui/shadcn'
import { cn } from '@/lib/utils'
import type { Session } from '@/pages/app/chatbotTypes'
import { chatWorkspaceTools } from './appLayoutNav'
import { buildConsumerAccountItems } from './consumerSidebarItems'

interface ConsumerSidebarProps {
  sessions: Session[]
  activeSessionId?: string
  isCollapsed: boolean
  isMobileDrawerOpen: boolean
  isMobileViewport: boolean
  collapseButtonRef: RefObject<HTMLButtonElement | null>
  fullUserName: string
  userInitials: string
  isPro: boolean
  coinBalance: number
  unreadCount: number
  canAccessAdmin: boolean
  onToggleCollapse: () => void
  onCloseMobileDrawer: () => void
  onCreateNewChat: () => void
  onSelectSession: (sid: string) => void
  onDeleteSession: (sid: string, e: ReactMouseEvent) => void
  onSignOut: () => void
}

export default function ConsumerSidebar({
  sessions, activeSessionId, isCollapsed, isMobileDrawerOpen, isMobileViewport, collapseButtonRef,
  fullUserName, userInitials, isPro, coinBalance, unreadCount, canAccessAdmin,
  onToggleCollapse, onCloseMobileDrawer, onCreateNewChat, onSelectSession, onDeleteSession, onSignOut,
}: ConsumerSidebarProps) {

  const navigate = useNavigate()
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)

  const closeAll = () => {
    setIsAccountMenuOpen(false)
    onCloseMobileDrawer()
  }

  const accountItems = buildConsumerAccountItems({
    unreadCount,
    canAccessAdmin,
    onNavigatePath: (path) => {
      closeAll()
      navigate(path)
    },
    onCloseMenu: closeAll,
    onSignOut,
  })

  const formattedCredits = coinBalance.toLocaleString('id-ID')

  const renderContent = (mode: 'desktop' | 'mobile') => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 shrink-0 items-center justify-between px-3.5">
        <Link
          to="/chatbot"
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="px-3 pb-3">
        <Button
          size="default"
          className="w-full justify-start rounded-xl"
          onClick={() => {
            onCreateNewChat()
            closeAll()
          }}
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          <span>Chat Baru</span>
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 overscroll-contain">
        <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Riwayat Percakapan
        </p>
        {sessions.length === 0 ? (
          <p className="px-2 py-2 text-xs leading-relaxed text-muted-foreground">
            Belum ada percakapan tersimpan. Mulai obrolan baru di atas.
          </p>
        ) : (
          <div className="space-y-0.5">
            {sessions.map((s) => {
              const isActive = activeSessionId === s.id
              const label = s.title || 'Percakapan'
              return (
                <div
                  key={s.id}
                  className={cn(
                    'group flex items-center rounded-lg transition-colors',
                    isActive ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'hover:bg-muted/70'
                  )}
                >
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      onSelectSession(s.id)
                      closeAll()
                    }}
                    className={cn(
                      'flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
                      isActive ? 'font-semibold text-foreground' : 'text-sidebar-foreground'
                    )}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus percakapan ${label}`}
                    title="Hapus percakapan"
                    onClick={(e) => onDeleteSession(s.id, e)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-[opacity,color,background-color] hover:bg-danger-soft hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-sidebar-border px-3 pt-2.5 pb-3">
        <nav aria-label="Alat Kulit" className="space-y-0.5 pb-2.5">
          <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Alat Kulit
          </p>
          {[...chatWorkspaceTools, { to: '/paket', icon: Crown, label: 'Paket Akses' }].map(
            ({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/dashboard'}
                onClick={closeAll}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-9 items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-brand-soft text-primary'
                      : 'text-sidebar-foreground hover:bg-muted/80 hover:text-foreground'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </NavLink>
            )
          )}
        </nav>

        <DropdownMenu open={isAccountMenuOpen} onOpenChange={setIsAccountMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Menu Akun: ${fullUserName}`}
              className="flex w-full items-center gap-2.5 rounded-xl border border-border/80 bg-card px-2.5 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                  isPro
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
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                      isPro ? 'bg-gold-soft text-gold' : 'bg-secondary text-secondary-foreground'
                    )}
                  >
                    {isPro ? 'PRO' : 'Free'}
                  </span>
                  <span>{formattedCredits} Credits</span>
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
        </DropdownMenu>
      </div>
    </div>
  )

  return (
    <>
      {!isCollapsed && (
        <aside
          id="cluv-consumer-sidebar"
          aria-label="Riwayat & menu Skincluv"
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
          <SheetContent
            side="left"
            aria-label="Riwayat & menu Skincluv"
            className="p-0"
          >
            <SheetTitle className="sr-only">Riwayat & menu Skincluv</SheetTitle>
            {renderContent('mobile')}
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}
