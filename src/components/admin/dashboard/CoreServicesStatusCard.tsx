import { Link } from 'react-router-dom'
import { BookOpen, CreditCard, Inbox, LayoutGrid, ShieldCheck } from 'lucide-react'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui'
import type { AdminPermissions } from '@/utils/adminPermissions'
import type { DashboardHealthSummary } from '@/hooks/useAdminDashboardSummary'
import {
  INITIAL_HEALTH_SERVICES,
  type ServiceDisplayStatus,
} from '@/components/admin/health/types'

interface CoreServicesStatusCardProps {
  permissions: AdminPermissions
  isLoading: boolean
  healthSummary: DashboardHealthSummary | null
  errorMessage?: string
}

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

export function CoreServicesStatusCard({
  permissions,
  isLoading,
  healthSummary,
  errorMessage,
}: CoreServicesStatusCardProps) {
  const canSeeWidgets = permissions.canSeeConfig || permissions.canSeeBusiness
  const canSeeOperations = permissions.canSeeUsers || permissions.canSeeConfig

  const servicesToRender =
    healthSummary && healthSummary.services.length > 0
      ? healthSummary.services
      : INITIAL_HEALTH_SERVICES

  const hasDownService = healthSummary !== null && healthSummary.downCount > 0

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple/20 bg-purple-soft text-purple"
            >
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <CardTitle>Status 3 Layanan Inti</CardTitle>
              <CardDescription className="text-xs">
                {permissions.isSuper
                  ? 'Kondisi terkini Supabase DB, Google Gemini, dan TriPay Gateway.'
                  : 'Cakupan menu Sintesis yang tersedia untuk peran Anda saat ini.'}
              </CardDescription>
            </div>
          </div>

          {permissions.isSuper && !isLoading && healthSummary && (
            <Badge
              variant={hasDownService ? 'destructive' : 'brand'}
              size="sm"
              className="w-fit shrink-0 tabular-nums"
            >
              {healthSummary.operationalCount}/{healthSummary.totalServices} Aktif ·{' '}
              {healthSummary.avgLatencyMs.toLocaleString('id-ID')}{'\u00A0'}ms
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {permissions.isSuper ? (
          isLoading ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : errorMessage ? (
            <p className="text-sm text-destructive">{errorMessage}</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {servicesToRender.map((svc) => (
                <div
                  key={svc.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{svc.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {svc.latencyMs !== null
                        ? `Respons ${svc.latencyMs.toLocaleString('id-ID')}\u00A0ms`
                        : svc.provider}
                    </p>
                  </div>
                  <Badge
                    variant={getServiceBadgeVariant(svc.status)}
                    size="sm"
                    className="shrink-0"
                  >
                    {getServiceStatusLabel(svc.status)}
                  </Badge>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Anda masuk sebagai{' '}
              <strong className="font-semibold text-foreground">
                {permissions.roleBadgeInfo.label}
              </strong>
              . Pilih area operasional di bawah untuk langsung menindaklanjuti tugas harian.
            </p>
            <div className="flex flex-wrap gap-2">
              {permissions.canSeeUsers && (
                <Link
                  to="/admin/billing"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Badge variant="gold" className="px-3 py-1.5">
                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" /> Pelanggan &amp; Tagihan
                  </Badge>
                </Link>
              )}
              {canSeeWidgets && (
                <Link
                  to="/admin/widgets"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Badge variant="brand" className="px-3 py-1.5">
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" /> Widget Brand
                  </Badge>
                </Link>
              )}
              {permissions.canSeeAiBrain && (
                <Link
                  to="/admin/compliance"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Badge variant="brand" className="px-3 py-1.5">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Kepatuhan &amp; Bahan
                  </Badge>
                </Link>
              )}
              {canSeeOperations && (
                <Link
                  to="/admin/operations"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Badge variant="secondary" className="px-3 py-1.5">
                    <Inbox className="h-3.5 w-3.5" aria-hidden="true" /> Pesan CS &amp; Sistem
                  </Badge>
                </Link>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
