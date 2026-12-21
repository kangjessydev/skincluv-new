import { Link } from 'react-router-dom'
import { BookOpen, CreditCard, Package, Server, TrendingUp, Users, type LucideIcon } from 'lucide-react'
import { Card, Skeleton } from '@/components/ui/shadcn'
import type { AdminPermissions } from '@/utils/adminPermissions'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { cn } from '@/lib/utils'
import type {
  DashboardErrors,
  DashboardFinanceSummary,
  DashboardHealthSummary,
  DashboardUsersSummary,
} from '@/hooks/useAdminDashboardSummary'

interface AdminKpiGridProps {
  permissions: AdminPermissions
  isLoading: boolean
  usersSummary: DashboardUsersSummary | null
  financeSummary: DashboardFinanceSummary | null
  healthSummary: DashboardHealthSummary | null
  activeProductsCount: number | null
  errors: DashboardErrors
}

interface KpiCardDescriptor {
  id: string
  to?: string
  label: string
  icon: LucideIcon
  toneClass: string
  value: string
  meta: string
  metaTone?: 'positive' | 'alert' | 'muted'
}

export function AdminKpiGrid({
  permissions,
  isLoading,
  usersSummary,
  financeSummary,
  healthSummary,
  activeProductsCount,
  errors,
}: AdminKpiGridProps) {
  const cards: KpiCardDescriptor[] = []

  if (permissions.canSeeUsers) {
    cards.push({
      id: 'users',
      to: '/admin/users',
      label: 'Total Pengguna',
      icon: Users,
      toneClass: 'bg-brand-soft text-primary border-brand-line/70',
      value: usersSummary ? usersSummary.totalUsers.toLocaleString('id-ID') : '—',
      meta: errors.users
        ? errors.users
        : usersSummary
          ? `${usersSummary.activeSubscribers.toLocaleString('id-ID')} berlangganan aktif`
          : 'Memuat daftar pengguna…',
    })
  }

  if (permissions.canSeeBusiness) {
    cards.push(
      {
        id: 'revenue',
        to: '/admin/transactions?tab=tagihan',
        label: 'Omzet Bulan Ini',
        icon: CreditCard,
        toneClass: 'bg-gold-soft text-gold border-gold-line',
        value: financeSummary ? formatIdrCurrency(financeSummary.revenueIdr) : '—',
        meta: errors.finance
          ? errors.finance
          : financeSummary
            ? `${financeSummary.paidInvoicesCount} tagihan lunas · ${financeSummary.periodLabel.replace(/[()]/g, '')}`
            : 'Menghitung tagihan bulan ini…',
      },
      {
        id: 'ai-cost',
        to: '/admin/transactions?tab=biaya-ai',
        label: 'Biaya AI Bulan Ini',
        icon: TrendingUp,
        toneClass: 'bg-purple-soft text-purple border-purple/20',
        value: financeSummary ? formatIdrCurrency(financeSummary.aiCostIdr) : '—',
        meta: errors.finance
          ? errors.finance
          : financeSummary
            ? `${financeSummary.totalAiCalls.toLocaleString('id-ID')} panggilan ($${financeSummary.aiCostUsd.toFixed(3)})`
            : 'Menghitung pemakaian AI…',
      }
    )
  }

  if (permissions.isSuper) {
    const healthAllOk =
      healthSummary !== null &&
      healthSummary.totalServices > 0 &&
      healthSummary.operationalCount === healthSummary.totalServices
    cards.push({
      id: 'health',
      label: 'Status Layanan',
      icon: Server,
      toneClass: 'bg-info-soft text-info border-info/20',
      value: healthSummary
        ? `${healthSummary.operationalCount}/${healthSummary.totalServices} Aktif`
        : '—',
      meta: errors.health
        ? errors.health
        : healthSummary
          ? `Rata-rata respons 24 jam: ${healthSummary.avgLatencyMs.toLocaleString('id-ID')}\u00A0ms`
          : 'Mengecek layanan utama…',
      metaTone: healthSummary
        ? healthSummary.downCount > 0
          ? 'alert'
          : healthAllOk
            ? 'positive'
            : 'muted'
        : 'muted',
    })
  } else if (permissions.canSeeConfig) {
    cards.push({
      id: 'products',
      to: '/admin/products?tab=produk',
      label: 'Katalog Produk',
      icon: Package,
      toneClass: 'bg-info-soft text-info border-info/20',
      value: activeProductsCount !== null ? `${activeProductsCount.toLocaleString('id-ID')} Aktif` : '—',
      meta: errors.products ?? 'Produk aktif untuk rekomendasi',
    })
  }

  if (cards.length === 0 && permissions.canSeeAiBrain) {
    cards.push({
      id: 'knowledge-ingredients',
      to: '/admin/products?tab=bahan',
      icon: BookOpen,
      toneClass: 'bg-brand-soft text-primary border-brand-line/70',
      value: 'Kurasi',
      label: 'Kamus Bahan AI',
      meta: 'Aturan interaksi & profil bahan skincare',
    })
  }

  if (cards.length === 0) return null

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const IconComponent = card.icon
        const cardContent = (
          <Card
            className={cn(
              'h-full p-5 transition-[border-color,box-shadow] duration-150',
              card.to && 'hover:border-brand-line hover:shadow-sm'
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">{card.label}</span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                  card.toneClass
                )}
              >
                <IconComponent className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-3">
              {isLoading ? (
                <Skeleton className="h-8 w-28" />
              ) : (
                <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {card.value}
                </div>
              )}
            </div>

            <p
              className={cn(
                'mt-2 text-xs leading-snug',
                card.metaTone === 'alert'
                  ? 'font-medium text-destructive'
                  : card.metaTone === 'positive'
                    ? 'font-medium text-primary'
                    : 'text-muted-foreground'
              )}
            >
              {card.meta}
            </p>
          </Card>
        )

        return card.to ? (
          <Link
            key={card.id}
            to={card.to}
            className="block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {cardContent}
          </Link>
        ) : (
          <div key={card.id}>{cardContent}</div>
        )
      })}
    </div>
  )
}
