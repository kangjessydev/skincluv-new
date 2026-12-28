import { Link } from 'react-router-dom'
import {
  CreditCard,
  Inbox,
  LayoutGrid,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Card, Skeleton } from '@/components/ui'
import type { AdminPermissions } from '@/utils/adminPermissions'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import { cn } from '@/lib/utils'
import {
  formatWibMonthLabel,
  type SintesisFunnelSummary,
} from './sintesisSummaryTypes'

interface AdminKpiGridProps {
  permissions: AdminPermissions
  isLoading: boolean
  funnel: SintesisFunnelSummary | null
  errorMessage?: string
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
  funnel,
  errorMessage,
}: AdminKpiGridProps) {
  const cards: KpiCardDescriptor[] = []
  const plgTotalToday = funnel
    ? funnel.plg_today.script_checks + funnel.plg_today.inci_checks
    : 0
  const activePaidTotal = funnel
    ? funnel.subscribers.comply_active + funnel.subscribers.brand_suite_active
    : 0
  const canOpenWidgets = permissions.canSeeConfig || permissions.canSeeBusiness

  cards.push({
    id: 'plg-today',
    to: permissions.canSeeAiBrain ? '/admin/compliance?tab=aturan' : undefined,
    label: 'Cek PLG Hari Ini',
    icon: ShieldCheck,
    toneClass: 'bg-brand-soft text-primary border-brand-line/70',
    value: funnel ? plgTotalToday.toLocaleString('id-ID') : '—',
    meta: errorMessage
      ? errorMessage
      : funnel
        ? `${funnel.plg_today.script_checks} skrip · ${funnel.plg_today.inci_checks} INCI · ${funnel.plg_today.anon_quota_hits_today} mentok 3x/hr`
        : 'Menghitung pemeriksaan hari ini…',
  })

  const partnerSuffix =
    funnel && funnel.subscribers.founding_partner_active > 0
      ? ` · ${funnel.subscribers.founding_partner_active} Partner`
      : ''

  cards.push({
    id: 'subscribers',
    to: permissions.canSeeUsers ? '/admin/billing?tab=pelanggan' : undefined,
    label: 'Pelanggan Aktif',
    icon: Users,
    toneClass: 'bg-info-soft text-info border-info/20',
    value: funnel ? activePaidTotal.toLocaleString('id-ID') : '—',
    meta: errorMessage
      ? errorMessage
      : funnel
        ? `${funnel.subscribers.comply_active} Comply · ${funnel.subscribers.brand_suite_active} Brand Suite${partnerSuffix}`
        : 'Memuat status pelanggan…',
  })

  if (permissions.canSeeBusiness) {
    const rev = funnel?.revenue_month_idr
    const paidCount = funnel?.paid_invoices_month_count ?? 0
    const monthLabel = funnel ? formatWibMonthLabel(funnel.wib_month) : 'Bulan Ini'
    cards.push({
      id: 'revenue',
      to: '/admin/billing?tab=tagihan',
      label: 'Omzet Bulan Ini',
      icon: CreditCard,
      toneClass: 'bg-gold-soft text-gold border-gold-line',
      value: rev !== null && rev !== undefined ? formatIdrCurrency(rev) : '—',
      meta: errorMessage
        ? errorMessage
        : funnel
          ? `${paidCount.toLocaleString('id-ID')} tagihan lunas · ${monthLabel}`
          : 'Menghitung omzet bulan ini…',
    })
  }

  cards.push({
    id: 'widgets',
    to: canOpenWidgets ? '/admin/widgets' : undefined,
    label: 'Widget Aktif & SKU',
    icon: LayoutGrid,
    toneClass: 'bg-purple-soft text-purple border-purple/20',
    value: funnel ? `${funnel.widgets.published_count.toLocaleString('id-ID')} Widget` : '—',
    meta: errorMessage
      ? errorMessage
      : funnel
        ? `${funnel.widgets.total_skus.toLocaleString('id-ID')} SKU aktif · ${funnel.plg_today.safe_rewrites_month} rewrite AI bln ini`
        : 'Menghitung widget brand aktif…',
  })

  if (permissions.canSeeUsers) {
    const openCs = funnel?.action_queue.open_cs_messages
    const hasOpenCs = typeof openCs === 'number' && openCs > 0
    cards.push({
      id: 'cs-open',
      to: '/admin/operations?tab=pesan-cs',
      label: 'Tiket CS Menunggu',
      icon: Inbox,
      toneClass: hasOpenCs
        ? 'bg-danger-soft text-destructive border-destructive/30'
        : 'bg-brand-soft text-primary border-brand-line/70',
      value: typeof openCs === 'number' ? openCs.toLocaleString('id-ID') : '—',
      meta: errorMessage
        ? errorMessage
        : typeof openCs === 'number'
          ? hasOpenCs
            ? 'Perlu balasan tim CS segera'
            : 'Semua pesan sudah ditangani'
          : 'Memeriksa kotak masuk CS…',
      metaTone: typeof openCs === 'number' ? (hasOpenCs ? 'alert' : 'positive') : 'muted',
    })
  }

  const gridClass =
    cards.length >= 5
      ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'
      : 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'

  return (
    <div className={gridClass}>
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
