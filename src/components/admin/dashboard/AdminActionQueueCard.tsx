import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Inbox,
  Tag,
} from 'lucide-react'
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
import { formatIdrCurrency, formatWibShortDate } from '@/utils/ledgerFormatters'
import {
  formatPlanShortLabel,
  type SintesisFunnelSummary,
} from './sintesisSummaryTypes'

interface AdminActionQueueCardProps {
  permissions: AdminPermissions
  isLoading: boolean
  funnel: SintesisFunnelSummary | null
  errorMessage?: string
}

export function AdminActionQueueCard({
  permissions,
  isLoading,
  funnel,
  errorMessage,
}: AdminActionQueueCardProps) {
  const openCs = permissions.canSeeUsers ? (funnel?.action_queue.open_cs_messages ?? 0) : 0
  const unpaidCount = permissions.canSeeBusiness
    ? (funnel?.action_queue.unpaid_invoices_7d_count ?? 0)
    : 0
  const recentUnpaid = permissions.canSeeBusiness
    ? (funnel?.action_queue.recent_unpaid_invoices ?? [])
    : []
  const expiringSubs = permissions.canSeeUsers ? (funnel?.subscribers.expiring_7d_count ?? 0) : 0
  const expiringPromos = funnel?.action_queue.expiring_promos_7d ?? []

  const totalActionItems =
    (openCs > 0 ? 1 : 0) +
    (unpaidCount > 0 ? 1 : 0) +
    (expiringSubs > 0 ? 1 : 0) +
    expiringPromos.length

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold"
            >
              <AlertTriangle className="h-[18px] w-[18px]" />
            </span>
            <div>
              <CardTitle className="text-sm font-bold">Antrean Tindakan</CardTitle>
              <CardDescription className="text-xs">
                Tagihan tertunda, paket hampir habis, promo berakhir, dan pesan CS menunggu.
              </CardDescription>
            </div>
          </div>
          {isLoading ? (
            <Skeleton className="h-6 w-16 rounded-full" />
          ) : (
            <Badge
              size="sm"
              variant={totalActionItems > 0 ? 'gold' : 'teal'}
              className="shrink-0 tabular-nums"
            >
              {totalActionItems > 0 ? `${totalActionItems} Perlu Cek` : 'Bersih'}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-2.5">
        {errorMessage ? (
          <p className="text-xs text-destructive">{errorMessage}</p>
        ) : isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ) : totalActionItems === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-brand-line/60 bg-brand-soft/40 px-3.5 py-3 text-xs text-foreground">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Tidak ada antrean mendesak saat ini. Semua operasional Sintesis terkendali.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {openCs > 0 && (
              <Link
                to="/admin/operations?tab=pesan-cs"
                className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm transition-colors hover:border-brand-line hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Inbox className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
                  <span className="truncate font-medium text-foreground">
                    {openCs.toLocaleString('id-ID')} pesan CS menunggu respons
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary">
                  Buka CS
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            )}

            {expiringSubs > 0 && (
              <Link
                to="/admin/billing?tab=pelanggan"
                className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm transition-colors hover:border-brand-line hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  <span className="truncate font-medium text-foreground">
                    {expiringSubs.toLocaleString('id-ID')} pelanggan aktif berakhir &lt; 7 hari
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary">
                  Follow-up
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            )}

            {expiringPromos.map((promo) => {
              const rowBody = (
                <>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Tag className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                    <span className="min-w-0 truncate text-sm font-medium text-foreground">
                      Promo {promo.name}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        · {promo.is_expired ? 'Sudah berakhir' : `Habis ${formatWibShortDate(promo.promo_ends_at)}`}
                      </span>
                    </span>
                  </span>
                  {permissions.canSeeBusiness && (
                    <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-primary">
                      Atur Paket
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  )}
                </>
              )

              return permissions.canSeeBusiness ? (
                <Link
                  key={promo.id}
                  to="/admin/billing?tab=paket"
                  className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-gold-line/70 bg-gold-soft/40 px-3.5 py-2.5 transition-colors hover:border-brand-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {rowBody}
                </Link>
              ) : (
                <div
                  key={promo.id}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-gold-line/70 bg-gold-soft/40 px-3.5 py-2.5"
                >
                  {rowBody}
                </div>
              )
            })}

            {unpaidCount > 0 && (
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <CreditCard className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                    {unpaidCount.toLocaleString('id-ID')} tagihan UNPAID (7 hari terakhir)
                  </span>
                  <Link
                    to="/admin/billing?tab=tagihan"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                  >
                    Cek Tagihan
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
                {recentUnpaid.length > 0 && (
                  <ul className="mt-2 divide-y divide-border/70">
                    {recentUnpaid.map((inv) => (
                      <li
                        key={inv.id}
                        className="flex items-center justify-between gap-2 py-1.5 text-xs first:pt-0 last:pb-0"
                      >
                        <span className="min-w-0 truncate text-foreground">
                          <span className="font-medium">{inv.customer_name}</span>
                          <span className="text-muted-foreground">
                            {' '}
                            · {formatPlanShortLabel(inv.plan)} · {formatWibShortDate(inv.created_at)}
                          </span>
                        </span>
                        <span className="shrink-0 font-semibold text-foreground tabular-nums">
                          {formatIdrCurrency(inv.amount_idr)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
