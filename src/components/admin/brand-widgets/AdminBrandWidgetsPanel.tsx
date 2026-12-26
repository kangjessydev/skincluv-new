import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Eye, EyeOff, Package, Power, RefreshCw } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Modal,
  type DataTableColumn,
} from '@/components/ui'
import { formatIdrCurrency, formatWibShortDate } from '@/utils/ledgerFormatters'
import { getMainAppDashboardHref } from '@/utils/appSurface'
import {
  MAX_WIDGET_SKUS,
  fetchAdminBrandWidgets,
  fetchWidgetSkus,
  getSafeHttpsUrl,
  toggleBrandWidgetPublished,
  toggleWidgetSkuActive,
  type AdminBrandWidgetRow,
  type AdminWidgetSkuRow,
} from './brandWidgetsService'

function buildPublicWidgetHref(brandSlug: string): string {
  const appLink = getMainAppDashboardHref()
  if (appLink.isExternal) {
    const origin = new URL(appLink.href).origin
    return `${origin}/w/${encodeURIComponent(brandSlug)}`
  }
  return `/w/${encodeURIComponent(brandSlug)}`
}

export function AdminBrandWidgetsPanel() {
  const [widgets, setWidgets] = useState<AdminBrandWidgetRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [togglingWidgetId, setTogglingWidgetId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const [selectedWidget, setSelectedWidget] = useState<AdminBrandWidgetRow | null>(null)
  const [skus, setSkus] = useState<AdminWidgetSkuRow[]>([])
  const [isLoadingSkus, setIsLoadingSkus] = useState(false)
  const [skuError, setSkuError] = useState<string | null>(null)
  const [togglingSkuId, setTogglingSkuId] = useState<string | null>(null)

  const loadWidgets = useCallback(async () => {
    setIsLoading(true)
    try {
      const rows = await fetchAdminBrandWidgets()
      setWidgets(rows)
    } catch (err) {
      setFeedback({ type: 'error', message: err instanceof Error ? err.message : 'Gagal memuat widget brand.' })
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadWidgets()
  }, [loadWidgets])

  const openSkusModal = useCallback(async (widget: AdminBrandWidgetRow) => {
    setSelectedWidget(widget)
    setSkus([])
    setSkuError(null)
    setIsLoadingSkus(true)
    try {
      const rows = await fetchWidgetSkus(widget.id)
      setSkus(rows)
    } catch (err) {
      setSkuError(err instanceof Error ? err.message : 'Gagal memuat daftar SKU.')
    } finally {
      setIsLoadingSkus(false)
    }
  }, [])

  const handleTogglePublished = useCallback(
    async (widget: AdminBrandWidgetRow) => {
      if (togglingWidgetId) return
      const nextPublished = !widget.is_published
      setTogglingWidgetId(widget.id)
      setFeedback(null)
      try {
        await toggleBrandWidgetPublished(widget.id, nextPublished)
        setWidgets((prev) =>
          prev.map((w) => (w.id === widget.id ? { ...w, is_published: nextPublished } : w))
        )
        setFeedback({
          type: 'success',
          message: `Widget "${widget.brand_name}" ${nextPublished ? 'ditayangkan' : 'ditarik ke draf'}.`,
        })
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : 'Gagal mengubah status tayang widget.',
        })
      } finally {
        setTogglingWidgetId(null)
      }
    },
    [togglingWidgetId]
  )

  const handleToggleSku = useCallback(
    async (sku: AdminWidgetSkuRow) => {
      if (togglingSkuId) return
      const nextActive = !sku.is_active
      setTogglingSkuId(sku.id)
      setSkuError(null)
      try {
        await toggleWidgetSkuActive(sku.id, nextActive)
        setSkus((prev) =>
          prev.map((item) => (item.id === sku.id ? { ...item, is_active: nextActive } : item))
        )
        setWidgets((prev) =>
          prev.map((w) =>
            w.id === sku.widget_id
              ? { ...w, active_skus: Math.max(0, w.active_skus + (nextActive ? 1 : -1)) }
              : w
          )
        )
      } catch (err) {
        setSkuError(err instanceof Error ? err.message : 'Gagal mengubah status SKU.')
      } finally {
        setTogglingSkuId(null)
      }
    },
    [togglingSkuId]
  )

  const columns = useMemo<readonly DataTableColumn<AdminBrandWidgetRow>[]>(
    () => [
      {
        key: 'brand',
        header: 'Brand & Slug',
        render: (w) => (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-foreground">{w.brand_name}</span>
              {w.is_system_demo && <Badge size="sm" variant="gold">Demo</Badge>}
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
        key: 'skus',
        header: 'SKU Aktif / Total',
        align: 'center',
        numeric: true,
        render: (w) => (
          <Badge size="sm" variant="neutral" className="tabular-nums">
            {w.active_skus}/{w.total_skus} (maks {MAX_WIDGET_SKUS})
          </Badge>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        align: 'center',
        render: (w) => (
          <Badge size="sm" variant={w.is_published ? 'teal' : 'neutral'}>
            {w.is_published ? 'Terbit' : 'Draf'}
          </Badge>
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
              <Button variant="outline" size="sm" onClick={() => void openSkusModal(w)} iconLeft={<Package className="h-3.5 w-3.5" aria-hidden="true" />}>
                Lihat SKU
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={busy || Boolean(togglingWidgetId)}
                loading={busy}
                onClick={() => void handleTogglePublished(w)}
                iconLeft={!busy ? (w.is_published ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />) : undefined}
              >
                {w.is_published ? 'Nonaktifkan' : 'Terbitkan'}
              </Button>
            </div>
          )
        },
      },
    ],
    [togglingWidgetId, openSkusModal, handleTogglePublished]
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Moderasi Widget Brand</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pantau halaman Hosted Widget (/w/:brandSlug), status tayang, dan moderasi SKU produk klien.
          </p>
        </div>
        <Button variant="outline" size="sm" loading={isLoading} onClick={() => void loadWidgets()} iconLeft={!isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}>
          Segarkan
        </Button>
      </div>

      {feedback && (
        <Alert variant={feedback.type === 'success' ? 'success' : 'danger'} compact onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      <Card size="none" className="overflow-hidden">
        <div className="p-4">
          <DataTable
            caption="Daftar Widget Brand"
            columns={columns}
            data={widgets}
            rowKey={(w) => w.id}
            loading={isLoading}
            emptyState="Belum ada Widget Brand yang terdaftar."
          />
        </div>
      </Card>

      <Modal
        open={Boolean(selectedWidget)}
        onClose={() => setSelectedWidget(null)}
        size="lg"
        title={selectedWidget ? `SKU Produk: ${selectedWidget.brand_name}` : 'Daftar SKU'}
        description={selectedWidget ? `Halaman publik: /w/${selectedWidget.brand_slug} · Moderasi toggle aktif/nonaktif.` : undefined}
        footer={<Button variant="outline" size="sm" onClick={() => setSelectedWidget(null)}>Tutup</Button>}
      >
        <div className="space-y-3">
          {skuError && <Alert variant="danger" compact>{skuError}</Alert>}
          {isLoadingSkus ? (
            <p className="py-6 text-center text-xs text-muted-foreground">Memuat daftar SKU…</p>
          ) : skus.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">Widget ini belum memiliki produk SKU.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {skus.map((sku) => {
                const safeBuyUrl = getSafeHttpsUrl(sku.buy_url)
                const busy = togglingSkuId === sku.id
                return (
                  <div key={sku.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-foreground">{sku.product_name}</span>
                        <Badge size="sm" variant={sku.is_active ? 'teal' : 'neutral'}>
                          {sku.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                        <span>{sku.category}</span>
                        <span>· {formatIdrCurrency(sku.price_idr)}</span>
                        <span>· {sku.inci_count} INCI</span>
                        {sku.bpom_nie && <span>· NIE: {sku.bpom_nie}</span>}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {safeBuyUrl && (
                        <Button href={safeBuyUrl} target="_blank" rel="noopener noreferrer" variant="outline" size="icon-sm" aria-label={`Buka link beli ${sku.product_name}`}>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      )}
                      <Button variant="outline" size="sm" disabled={busy || Boolean(togglingSkuId)} loading={busy} onClick={() => void handleToggleSku(sku)} iconLeft={!busy ? <Power className="h-3 w-3" aria-hidden="true" /> : undefined}>
                        {sku.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
