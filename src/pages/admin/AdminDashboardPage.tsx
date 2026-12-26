import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Cpu, Layers, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { useAdminDashboardSummary } from '@/hooks/useAdminDashboardSummary'
import { AdminKpiGrid } from '@/components/admin/dashboard/AdminKpiGrid'
import { DailyCircuitBreakerCard } from '@/components/admin/dashboard/DailyCircuitBreakerCard'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui'
import type { ServiceDisplayStatus } from '@/components/admin/health/types'

function getServiceBadgeVariant(status: ServiceDisplayStatus) {
  switch (status) {
    case 'operational':
      return 'brand' as const
    case 'down':
      return 'destructive' as const
    case 'testing':
      return 'secondary' as const
    default:
      return 'gold' as const
  }
}

function getServiceStatusLabel(status: ServiceDisplayStatus): string {
  switch (status) {
    case 'operational':
      return 'Aktif'
    case 'degraded':
      return 'Terbatas'
    case 'down':
      return 'Gangguan'
    case 'testing':
      return 'Mengecek'
    default:
      return 'Belum Diatur'
  }
}

export default function AdminDashboardPage() {
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])
  const summary = useAdminDashboardSummary(permissions)

  const quickActions = useMemo(() => {
    const items: Array<{ to: string; label: string; badge: string; show: boolean }> = [
      { to: '/admin/users', label: 'Lihat Pengguna & Saldo Credits', badge: 'Pengguna', show: permissions.canSeeUsers },
      { to: '/admin/transactions?tab=tagihan', label: 'Cek Tagihan & Aktifkan Paket', badge: 'Tagihan', show: permissions.canSeeBusiness },
      { to: '/admin/transactions?tab=paket', label: 'Atur Harga & Paket Akses', badge: 'Paket', show: permissions.canSeeBusiness },
      { to: '/admin/products?tab=widget', label: 'Moderasi Widget Brand', badge: 'Widget', show: permissions.canSeeConfig },
      { to: '/admin/products?tab=aturan', label: 'Aturan Kepatuhan BPOM/AHR', badge: 'Aturan', show: permissions.canSeeAiBrain },
      { to: '/admin/products?tab=bahan', label: 'Kamus Bahan AI', badge: 'Bahan', show: permissions.canSeeAiBrain },
      { to: '/admin/settings?tab=model', label: 'Model AI & API Key', badge: 'AI', show: permissions.canSeeConfig },
      { to: '/admin/settings?tab=pesan-cs', label: 'Baca Pesan Masuk CS', badge: 'CS', show: permissions.canSeeUsers },
    ]
    return items.filter((item) => item.show)
  }, [permissions.canSeeUsers, permissions.canSeeBusiness, permissions.canSeeConfig, permissions.canSeeAiBrain])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Ringkasan Admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau pengguna, transaksi, biaya AI, dan status layanan utama dalam satu layar.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={summary.isLoading}
          onClick={() => void summary.refresh()}
          className="w-fit bg-card"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${summary.isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Segarkan</span>
        </Button>
      </header>

      <AdminKpiGrid
        permissions={permissions}
        isLoading={summary.isLoading}
        usersSummary={summary.usersSummary}
        financeSummary={summary.financeSummary}
        healthSummary={summary.healthSummary}
        activeProductsCount={summary.activeProductsCount}
        errors={summary.errors}
      />

      {(permissions.canSeeBusiness || permissions.canSeeConfig) && (
        <DailyCircuitBreakerCard refreshToken={summary.lastUpdatedAt} compact />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-primary"
              >
                <Cpu className="h-5 w-5" />
              </span>
              <div>
                <CardTitle>Akses Cepat</CardTitle>
                <CardDescription className="text-xs">
                  Pintasan menuju tugas operasional yang paling sering dibuka.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {quickActions.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand-line hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="truncate">{item.label}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <Badge variant="secondary">{item.badge}</Badge>
                  <ArrowRight
                    className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple/20 bg-purple-soft text-purple"
              >
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <CardTitle>Status Layanan</CardTitle>
                <CardDescription className="text-xs">
                  {permissions.isSuper
                    ? 'Kondisi terbaru database, penyimpanan, AI, pencarian, dan pembayaran.'
                    : 'Cakupan menu yang tersedia untuk peran Anda saat ini.'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {permissions.isSuper ? (
              summary.isLoading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-7 w-full rounded-full" />
                  <Skeleton className="h-7 w-4/5 rounded-full" />
                </div>
              ) : summary.healthSummary && summary.healthSummary.services.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {summary.healthSummary.services.map((svc) => (
                    <Badge key={svc.id} variant={getServiceBadgeVariant(svc.status)} className="px-3 py-1.5">
                      {svc.name}: {getServiceStatusLabel(svc.status)}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {summary.errors.health || 'Status layanan belum tersedia saat ini.'}
                </p>
              )
            ) : (
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Anda masuk sebagai{' '}
                  <strong className="font-semibold text-foreground">
                    {permissions.roleBadgeInfo.label}
                  </strong>
                  .
                  {permissions.canSeeConfig &&
                    summary.activeProductsCount !== null &&
                    ` Saat ini ada ${summary.activeProductsCount} produk aktif di katalog.`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {permissions.canSeeUsers && (
                    <Link to="/admin/users" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full">
                      <Badge variant="brand" className="px-3 py-1.5">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" /> Pengguna
                      </Badge>
                    </Link>
                  )}
                  {permissions.canSeeBusiness && (
                    <Link to="/admin/transactions?tab=paket" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full">
                      <Badge variant="gold" className="px-3 py-1.5">
                        <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Paket Akses
                      </Badge>
                    </Link>
                  )}
                  {permissions.canSeeAiBrain && (
                    <Link to="/admin/products?tab=bahan" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full">
                      <Badge variant="brand" className="px-3 py-1.5">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Kamus Bahan
                      </Badge>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
