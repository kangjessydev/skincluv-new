import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Alert, Button, Card, DataTable } from '@/components/ui'
import {
  fetchAdminBrandWidgets,
  fetchWidgetSkus,
  toggleBrandWidgetPublished,
  toggleWidgetSkuActive,
  type AdminBrandWidgetRow,
  type AdminWidgetSkuRow,
} from './brandWidgetsService'
import { createBrandWidgetColumns } from './brandWidgetColumns'
import { WidgetSkusModal } from './WidgetSkusModal'

export function AdminBrandWidgetsPanel() {
  const [widgets, setWidgets] = useState<AdminBrandWidgetRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [togglingWidgetId, setTogglingWidgetId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  )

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
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Gagal memuat widget brand.',
      })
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
          prev.map((w) => {
            if (w.id !== widget.id) return w
            const rlsBlocked =
              !w.is_system_demo &&
              nextPublished &&
              w.brand_suite_status !== 'active' &&
              w.brand_suite_status !== 'staff'
            return { ...w, is_published: nextPublished, is_rls_blocked: rlsBlocked }
          })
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

  const rlsBlockedCount = useMemo(
    () => widgets.filter((w) => w.is_rls_blocked).length,
    [widgets]
  )

  const columns = useMemo(
    () =>
      createBrandWidgetColumns({
        togglingWidgetId,
        onOpenSkus: (w) => void openSkusModal(w),
        onTogglePublished: (w) => void handleTogglePublished(w),
      }),
    [togglingWidgetId, openSkusModal, handleTogglePublished]
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Moderasi Widget Brand</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pantau halaman Hosted Widget (/w/:brandSlug), status langganan Brand Suite pemilik, dan
            kelengkapan SKU produk.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          loading={isLoading}
          onClick={() => void loadWidgets()}
          iconLeft={!isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
        >
          Segarkan
        </Button>
      </div>

      {rlsBlockedCount > 0 && (
        <Alert
          variant="warning"
          compact
          icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
        >
          {rlsBlockedCount} widget berstatus <strong>Terbit</strong> sedang otomatis tertutup dari
          publik oleh RLS karena paket Brand Suite pemiliknya telah berakhir atau tidak aktif.
        </Alert>
      )}

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'danger'}
          compact
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      <Card size="none" className="overflow-hidden">
        <div className="p-4">
          <DataTable
            caption="Daftar Widget Brand dan Status Paket Pemilik"
            columns={columns}
            data={widgets}
            rowKey={(w) => w.id}
            loading={isLoading}
            emptyState="Belum ada Widget Brand yang terdaftar."
          />
        </div>
      </Card>

      <WidgetSkusModal
        widget={selectedWidget}
        skus={skus}
        isLoading={isLoadingSkus}
        errorMessage={skuError}
        togglingSkuId={togglingSkuId}
        onClose={() => setSelectedWidget(null)}
        onToggleSku={(sku) => void handleToggleSku(sku)}
      />
    </div>
  )
}
