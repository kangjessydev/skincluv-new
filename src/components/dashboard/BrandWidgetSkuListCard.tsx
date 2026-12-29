// src/components/dashboard/BrandWidgetSkuListCard.tsx
// Compact product list card for Link Konsultasi Toko (max 30 products counter & CRUD actions).

import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import type { BrandWidgetProduct } from '@/types/database'
import { MAX_WIDGET_SKUS } from '@/utils/brandWidgetValidation'

interface BrandWidgetSkuListCardProps {
  hasWidget: boolean
  products: BrandWidgetProduct[]
  onAdd: () => void
  onEdit: (sku: BrandWidgetProduct) => void
  onDelete: (sku: BrandWidgetProduct) => void
}

export function BrandWidgetSkuListCard({
  hasWidget,
  products,
  onAdd,
  onEdit,
  onDelete,
}: BrandWidgetSkuListCardProps) {
  const isCapReached = products.length >= MAX_WIDGET_SKUS

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-foreground">Daftar Produk</h3>
          <Badge variant={isCapReached ? 'gold' : 'secondary'} size="sm" className="tabular-nums">
            {products.length} / {MAX_WIDGET_SKUS} Produk
          </Badge>
        </div>
        <Button
          variant="primary"
          size="sm"
          disabled={!hasWidget || isCapReached}
          iconLeft={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={onAdd}
        >
          Tambah Produk (maks. {MAX_WIDGET_SKUS})
        </Button>
      </div>

      {!hasWidget ? (
        <p className="text-sm text-muted-foreground">
          Simpan pengaturan toko di atas dulu ya sebelum menambahkan produk.
        </p>
      ) : products.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada produk. Tambahkan produk beserta daftar bahan dan link toko online-mu.
        </p>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border">
          {products.map((sku) => (
            <div key={sku.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-bold text-foreground">
                    {sku.product_name}
                  </span>
                  <Badge variant={sku.is_active === false ? 'secondary' : 'brand'} size="sm">
                    {sku.category}
                  </Badge>
                  {sku.bpom_nie && (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {sku.bpom_nie}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Rp {sku.price_idr.toLocaleString('id-ID')} · {sku.inci_list.length} bahan
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Edit ${sku.product_name}`}
                  onClick={() => onEdit(sku)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  aria-label={`Hapus ${sku.product_name}`}
                  onClick={() => onDelete(sku)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
