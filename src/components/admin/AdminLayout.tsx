import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Menu, ShieldCheck } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { getMainAppDashboardHref } from '@/utils/appSurface'
import { useAdminOpenCsCount } from '@/hooks/useAdminOpenCsCount'
import { cn } from '@/lib/utils'
import { Badge, Sheet, SheetContent, SheetTitle } from '@/components/ui'
import { CORE_ADMIN_NAV_ITEMS, filterAdminNavByPermissions } from './adminNavConfig'

function getRoleBadgeVariant(className: string) {
  if (className.includes('purple')) return 'secondary' as const
  if (className.includes('gold')) return 'gold' as const
  if (className.includes('blue')) return 'outline' as const
  return 'brand' as const
}

export default function AdminLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const location = useLocation()
  const { userRoles, isAdmin } = useAuthStore()

  const closeDrawer = useCallback(() => setIsMobileOpen(false), [])

  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])
  const coreItems = useMemo(
    () => filterAdminNavByPermissions(CORE_ADMIN_NAV_ITEMS, permissions),
    [permissions]
  )
  const openCsCount = useAdminOpenCsCount(permissions.canSeeUsers, location.pathname)
  const mainAppLink = useMemo(() => getMainAppDashboardHref(), [])
  const roleVariant = getRoleBadgeVariant(permissions.roleBadgeInfo.className)

  useEffect(() => {
    setIsMobileOpen(false)
  }, [location.pathname])

  const renderBackLink = (onClick?: () => void, fullWidth = false) => {
    const className = cn(
      'inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      fullWidth && 'w-full justify-center'
    )
    const content = (
      <>
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Kembali ke App</span>
      </>
    )
    return mainAppLink.isExternal ? (
      <a href={mainAppLink.href} rel="noopener noreferrer" onClick={onClick} className={className}>
        {content}
      </a>
    ) : (
      <Link to={mainAppLink.href} onClick={onClick} className={className}>
        {content}
      </Link>
    )
  }

  const renderSidebarBody = (onNavClick?: () => void) => (
    <div className="flex h-full flex-col bg-card text-card-foreground">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs"
          >
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <span className="block font-display text-base font-extrabold leading-none tracking-tight text-foreground">
              skincluv<span className="text-primary">.</span>
            </span>
            <span className="mt-1 block text-xs font-medium text-muted-foreground">
              Konsol Sintesis
            </span>
          </div>
        </div>
        <div>
          <Badge variant={roleVariant}>{permissions.roleBadgeInfo.label}</Badge>
        </div>
      </div>

      <nav aria-label="Navigasi Admin" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Menu Utama
        </p>
        {coreItems.map((item) => {
          const showCsBadge = item.to === '/admin/operations' && openCsCount > 0
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavClick}
              className={({ isActive }) =>
                cn(
                  'flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'bg-brand-soft font-semibold text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {showCsBadge && (
                <Badge
                  variant="gold"
                  size="sm"
                  className="shrink-0 px-2 py-0.5 text-[11px] tabular-nums"
                  aria-label={`${openCsCount} pesan CS menunggu`}
                >
                  {openCsCount > 99 ? '99+' : openCsCount}
                </Badge>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        {renderBackLink(onNavClick, true)}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-dvh w-full flex-col bg-muted/40 text-foreground font-[family-name:var(--font-admin)] [--font-display:var(--font-admin)] lg:flex-row">
      <aside
        aria-label="Sidebar Admin"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card lg:flex"
      >
        {renderSidebarBody()}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-md lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              aria-label="Buka navigasi"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-display text-sm font-extrabold text-foreground">
                skincluv<span className="text-primary">.</span> Admin
              </span>
              <Badge variant={roleVariant} className="hidden sm:inline-flex">
                {permissions.roleBadgeInfo.label}
              </Badge>
            </div>
          </div>
          {renderBackLink()}
        </header>

        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetContent
            side="left"
            isOpen={isMobileOpen}
            onBackClose={closeDrawer}
            aria-label="Menu navigasi admin"
            className="p-0"
          >
            <SheetTitle className="sr-only">Menu navigasi admin</SheetTitle>
            {renderSidebarBody(closeDrawer)}
          </SheetContent>
        </Sheet>

        <main className="min-w-0 flex-1 bg-muted/40 lg:min-h-dvh">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
