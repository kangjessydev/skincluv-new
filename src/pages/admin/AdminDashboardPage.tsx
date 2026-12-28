import { useMemo } from 'react'
import { RefreshCw } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { getAdminPermissions } from '@/utils/adminPermissions'
import { useAdminDashboardSummary } from '@/hooks/useAdminDashboardSummary'
import { AdminKpiGrid } from '@/components/admin/dashboard/AdminKpiGrid'
import { DailyCircuitBreakerCard } from '@/components/admin/dashboard/DailyCircuitBreakerCard'
import { AdminActionQueueCard } from '@/components/admin/dashboard/AdminActionQueueCard'
import { CoreServicesStatusCard } from '@/components/admin/dashboard/CoreServicesStatusCard'
import { Alert, Button } from '@/components/ui'

export default function AdminDashboardPage() {
  const { userRoles, isAdmin } = useAuthStore()
  const permissions = useMemo(() => getAdminPermissions(userRoles, isAdmin), [userRoles, isAdmin])
  const summary = useAdminDashboardSummary(permissions)
  const showCircuitBreaker = permissions.canSeeBusiness || permissions.canSeeConfig

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Beranda Sintesis</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau trafik PLG, pelanggan aktif, antrean tindakan, circuit breaker AI, dan layanan inti.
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

      {summary.errors.funnel && (
        <Alert variant="danger">{summary.errors.funnel}</Alert>
      )}

      <AdminKpiGrid
        permissions={permissions}
        isLoading={summary.isLoading}
        funnel={summary.funnel}
        errorMessage={summary.errors.funnel}
      />

      <div
        className={
          showCircuitBreaker
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-2'
            : 'grid grid-cols-1 gap-6'
        }
      >
        {showCircuitBreaker && (
          <DailyCircuitBreakerCard refreshToken={summary.lastUpdatedAt} compact />
        )}
        <AdminActionQueueCard
          permissions={permissions}
          isLoading={summary.isLoading}
          funnel={summary.funnel}
          errorMessage={summary.errors.funnel}
        />
      </div>

      <CoreServicesStatusCard
        permissions={permissions}
        isLoading={summary.isLoading}
        healthSummary={summary.healthSummary}
        errorMessage={summary.errors.health}
      />
    </div>
  )
}
