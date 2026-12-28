import { AlertTriangle, ExternalLink, Power } from 'lucide-react'
import { Alert, Badge, Button, Modal } from '@/components/ui'
import { formatIdrCurrency } from '@/utils/ledgerFormatters'
import {
  getSafeHttpsUrl,
  type AdminBrandWidgetRow,
  type AdminWidgetSkuRow,
} from './brandWidgetsService'

interface WidgetSkusModalProps {
  widget: AdminBrandWidgetRow | null
  skus: AdminWidgetSkuRow[]
  isLoading: boolean
  errorMessage: string | null
  togglingSkuId: string | null
  onClose: () => void
  onToggleSku: (sku: AdminWidgetSkuRow) => void
}

export function WidgetSkusModal({
  widget,
  skus,
  isLoading,
  errorMessage,
  togglingSkuId,
  onClose,
  onToggleSku,
}: WidgetSkusModalProps) {
  const missingBpomCount = skus.filter((s) => !s.bpom_nie || !s.bpom_nie.trim()).length

  return (
    <Modal
      open={Boolean(widget)}
      onClose={onClose}
      size="lg"
      title={widget ? `SKU Produk: ${widget.brand_name}` : 'Daftar SKU'}
      description={
        widget
          ? `Halaman publik: /w/${widget.brand_slug} · Moderasi toggle aktif/nonaktif dan cek kelengkapan BPOM NIE.`
          : undefined
      }
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Tutup
        </Button>
      }
    >
      <div className="space-y-3">
        {errorMessage && (
          <Alert variant="danger" compact>
            {errorMessage}
          </Alert>
        )}

        {!isLoading && missingBpomCount > 0 && (
          <Alert
            variant="warning"
            compact
            icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
          >
            {missingBpomCount} dari {skus.length} SKU belum mencantumkan nomor BPOM NIE.
          </Alert>
        )}

        {isLoading ? (
          <p className="py-6 text-center text-xs text-muted-foreground">Memuat daftar SKU…</p>
        ) : skus.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            Widget ini belum memiliki produk SKU.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {skus.map((sku) => {
              const safeBuyUrl = getSafeHttpsUrl(sku.buy_url)
              const busy = togglingSkuId === sku.id
              const hasBpomNie = Boolean(sku.bpom_nie && sku.bpom_nie.trim())
              return (
                <div
                  key={sku.id}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-foreground">
                        {sku.product_name}
                      </span>
                      <Badge size="sm" variant={sku.is_active ? 'teal' : 'neutral'}>
                        {sku.is_active ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                      {!hasBpomNie && (
                        <Badge
                          size="sm"
                          variant="gold"
                          icon={<AlertTriangle className="h-3 w-3" aria-hidden="true" />}
                        >
                          Tanpa BPOM NIE
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                      <span>{sku.category}</span>
                      <span>· {formatIdrCurrency(sku.price_idr)}</span>
                      <span>· {sku.inci_count} INCI</span>
                      {hasBpomNie && <span>· NIE: {sku.bpom_nie}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {safeBuyUrl && (
                      <Button
                        href={safeBuyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Buka link beli ${sku.product_name}`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy || Boolean(togglingSkuId)}
                      loading={busy}
                      onClick={() => onToggleSku(sku)}
                      iconLeft={!busy ? <Power className="h-3 w-3" aria-hidden="true" /> : undefined}
                    >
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
  )
}
