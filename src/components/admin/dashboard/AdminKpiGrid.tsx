import { Link } from 'react-router-dom'
import { BookMarked, BookOpen, CreditCard, Package, Server, TrendingUp, Users, type LucideIcon } from 'lucide-react'
import type { AdminPermissions } from '@/utils/adminPermissions'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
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
  to: string
  label: string
  icon: LucideIcon
  iconVariant: 'is-teal' | 'is-gold' | 'is-purple' | 'is-blue'
  value: string
  meta: string
  metaClass?: string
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
      iconVariant: 'is-teal',
      value: usersSummary ? usersSummary.totalUsers.toLocaleString('id-ID') : '—',
      meta: errors.users
        ? errors.users
        : usersSummary
          ? `${usersSummary.activeSubscribers.toLocaleString('id-ID')} berlangganan aktif`
          : 'Memuat direktori pelanggan',
    })
  }

  if (permissions.canSeeBusiness) {
    cards.push(
      {
        id: 'revenue',
        to: '/admin/transactions',
        label: 'Omzet Bulan Ini',
        icon: CreditCard,
        iconVariant: 'is-gold',
        value: financeSummary ? formatIdrCurrency(financeSummary.revenueIdr) : '—',
        meta: errors.finance
          ? errors.finance
          : financeSummary
            ? `${financeSummary.paidInvoicesCount} tagihan lunas (${financeSummary.periodLabel})`
            : 'Menghitung tagihan MTD',
      },
      {
        id: 'ai-cost',
        to: '/admin/financials',
        label: 'Estimasi Biaya AI',
        icon: TrendingUp,
        iconVariant: 'is-purple',
        value: financeSummary ? formatIdrCurrency(financeSummary.aiCostIdr) : '—',
        meta: errors.finance
          ? errors.finance
          : financeSummary
            ? `${financeSummary.totalAiCalls.toLocaleString('id-ID')} panggilan ($${financeSummary.aiCostUsd.toFixed(3)})`
            : 'Menghitung konsumsi token',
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
      to: '/admin/system-health',
      label: 'Kesehatan Sistem',
      icon: Server,
      iconVariant: 'is-blue',
      value: healthSummary
        ? `${healthSummary.operationalCount}/${healthSummary.totalServices} Aktif`
        : '—',
      meta: errors.health
        ? errors.health
        : healthSummary
          ? `Rata-rata latensi 24j: ${healthSummary.avgLatencyMs} ms`
          : 'Menjalankan probe layanan',
      metaClass: healthSummary ? (healthAllOk ? 'is-positive' : 'is-alert') : undefined,
    })
  } else if (permissions.canSeeConfig) {
    cards.push({
      id: 'products',
      to: '/admin/products',
      label: 'Katalog Produk',
      icon: Package,
      iconVariant: 'is-blue',
      value: activeProductsCount !== null ? `${activeProductsCount.toLocaleString('id-ID')} Aktif` : '—',
      meta: errors.products ?? 'Produk terdaftar di matching engine AI',
    })
  }

  if (cards.length === 0 && permissions.canSeeAiBrain) {
    cards.push(
      {
        id: 'knowledge-ingredients',
        to: '/admin/knowledge/ingredients',
        icon: BookOpen,
        iconVariant: 'is-teal',
        value: 'Kurasi',
        label: 'Kamus Bahan AI',
        meta: 'Aturan interaksi & profil bahan deterministik',
      },
      {
        id: 'knowledge-handbook',
        to: '/admin/knowledge/handbook',
        icon: BookMarked,
        iconVariant: 'is-purple',
        value: 'Panduan',
        label: 'Panduan Fitur & Formula',
        meta: 'Ontologi internal & referensi formula Skincluv',
      }
    )
  }

  if (cards.length === 0) return null

  return (
    <div className="cluv-stat-grid cols-4">
      {cards.map((card) => {
        const IconComponent = card.icon
        return (
          <Link key={card.id} to={card.to} className="cluv-stat-card is-interactive admin-kpi-link">
            <div className="cluv-stat-header">
              <span className="cluv-stat-label">{card.label}</span>
              <span className={`cluv-stat-icon ${card.iconVariant}`} aria-hidden="true">
                <IconComponent size={18} />
              </span>
            </div>
            {isLoading ? (
              <div className="cluv-skeleton is-title" />
            ) : (
              <div className="cluv-stat-val cluv-tabular-nums">{card.value}</div>
            )}
            <div className={`cluv-stat-meta ${card.metaClass ?? ''}`.trim()}>{card.meta}</div>
          </Link>
        )
      })}
    </div>
  )
}
