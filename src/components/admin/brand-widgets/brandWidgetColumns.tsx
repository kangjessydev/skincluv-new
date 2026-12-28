import { AlertTriangle, ExternalLink, Eye, EyeOff, Package } from 'lucide-react'
import { Badge, Button, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import { getMainAppDashboardHref } from '@/utils/appSurface'
import {
  MAX_WIDGET_SKUS,
  type AdminBrandWidgetRow,
  type OwnerBrandSuiteStatus,
} from './brandWidgetsService'

function buildPublicWidgetHref(brandSlug: string): string {
  const appLink = getMainAppDashboardHref()
  if (appLink.isExternal) {
    const origin = new URL(appLink.href).origin
    return `${origin}/w/${encodeURIComponent(brandSlug)}`
  }
  return `/w/${encodeURIComponent(brandSlug)}`
}

function getPlanBadgeMeta(status: OwnerBrandSuiteStatus): {
  label: string
  variant: BadgeVariant
} {
  switch (status) {
    case 'active':
      return { label: 'Brand Suite Aktif', variant: 'teal' }
    case 'expired':
      return { label: 'Brand Suite Berakhir', variant: 'gold' }
    case 'staff':
      return { label: 'Staf Admin', variant: 'purple' }
    case 'demo':
      return { label: 'Demo Sistem', variant: 'gold' }
    default:
      return { label: 'Tidak Aktif', variant: 'rose' }
  }
}

export function createBrandWidgetColumns(params: {
  togglingWidgetId: string | null
  onOpenSkus: (widget: AdminBrandWidgetRow) => void
  onTogglePublished: (widget: AdminBrandWidgetRow) => void
}): readonly DataTableColumn<AdminBrandWidgetRow>[] {
  const { togglingWidgetId, onOpenSkus, onTogglePublished } = params

  return [
    {
      key: 'brand',
      header: 'Brand & Slug',
      render: (w) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-foreground">{w.brand_name}</span>
            {w.is_system_demo && (
              <Badge size="sm" variant="gold">
                Demo
              </Badge>
            )}
          </div>
          <a
            href={buildPublicWidgetHref(w.brand_slug)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
          >
            <span>/w/{w.brand_slug}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Pemilik & Paket',
      render: (w) => {
        const planMeta = getPlanBadgeMeta(w.brand_suite_status)
        return (
          <div className="space-y-1">
            <div className="text-xs font-medium text-foreground">
              {w.is_system_demo
                ? 'Skincluv Demo'
                : w.owner_name ||
                  (w.owner_username ? `@${w.owner_username}` : 'Pemilik tanpa profil')}
              {!w.is_system_demo && w.owner_username && w.owner_name && (
                <span className="text-muted-foreground"> · @{w.owner_username}</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge size="sm" variant={planMeta.variant}>
                {planMeta.label}
              </Badge>
              {w.brand_suite_expires_at && (
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  s/d {formatWibShortDate(w.brand_suite_expires_at)}
                </span>
              )}
            </div>
          </div>
        )
      },
    },
    {
      key: 'skus',
      header: 'SKU',
      align: 'center',
      numeric: true,
      render: (w) => (
        <div className="flex flex-col items-center gap-1">
          <Badge size="sm" variant="neutral" className="tabular-nums">
            {w.active_skus}/{w.total_skus} (maks {MAX_WIDGET_SKUS})
          </Badge>
          {w.missing_bpom_skus > 0 && (
            <span className="text-[11px] font-medium text-gold tabular-nums">
              {w.missing_bpom_skus} tanpa NIE
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status Tayang',
      align: 'center',
      render: (w) => (
        <div className="flex flex-col items-center gap-1">
          <Badge size="sm" variant={w.is_published ? 'teal' : 'neutral'}>
            {w.is_published ? 'Terbit' : 'Draf'}
          </Badge>
          {w.is_rls_blocked && (
            <Badge
              size="sm"
              variant="rose"
              icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
            >
              Tertutup RLS
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'updated_at',
      header: 'Diperbarui',
      numeric: true,
      className: 'text-xs text-muted-foreground whitespace-nowrap',
      render: (w) => formatWibShortDate(w.updated_at),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (w) => {
        const busy = togglingWidgetId === w.id
        return (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenSkus(w)}
              iconLeft={<Package className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Lihat SKU
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy || Boolean(togglingWidgetId)}
              loading={busy}
              onClick={() => onTogglePublished(w)}
              iconLeft={
                !busy ? (
                  w.is_published ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                ) : undefined
              }
            >
              {w.is_published ? 'Nonaktifkan' : 'Terbitkan'}
            </Button>
          </div>
        )
      },
    },
  ]
}
