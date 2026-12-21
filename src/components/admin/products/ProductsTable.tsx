import { useMemo } from 'react'
import { ExternalLink, Image as ImageIcon, Package, Pencil, Power } from 'lucide-react'
import { Badge, Button, Card, DataTable, type BadgeVariant, type DataTableColumn } from '@/components/ui'
import { cn } from '@/lib/utils'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import { getSkinTypeLabel } from '@/utils/skinProfileOptions'
import { getListingTypeMeta, getSafeHttpUrl, type AdminProduct } from './types'

interface ProductsTableProps {
  products: AdminProduct[]
  totalCount: number
  searchQuery: string
  isLoading: boolean
  togglingId: string | null
  onEdit: (product: AdminProduct) => void
  onToggleActive: (product: AdminProduct) => void
}

function mapListingVariant(badgeClass: string): BadgeVariant {
  if (badgeClass.includes('gold')) return 'gold'
  if (badgeClass.includes('purple')) return 'purple'
  if (badgeClass.includes('teal')) return 'teal'
  return 'neutral'
}

export function ProductsTable({
  products,
  totalCount,
  searchQuery,
  isLoading,
  togglingId,
  onEdit,
  onToggleActive,
}: ProductsTableProps) {
  const renderActions = (product: AdminProduct) => {
    const safeMarketplaceUrl = getSafeHttpUrl(product.marketplace_url)
    const safeImageUrl = getSafeHttpUrl(product.image_url)
    const isBusy = togglingId === product.id

    return (
      <div className="flex flex-row items-center justify-end gap-1 whitespace-nowrap">
        {safeImageUrl && (
          <Button
            href={safeImageUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="outline"
            size="icon-sm"
            aria-label={`Lihat gambar ${product.name}`}
            title="Buka URL Gambar Produk"
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
        {safeMarketplaceUrl && (
          <Button
            href={safeMarketplaceUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="outline"
            size="icon-sm"
            aria-label={`Buka tautan marketplace ${product.name}`}
            title="Buka Link Marketplace"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onToggleActive(product)}
          disabled={isBusy || Boolean(togglingId)}
          title={product.is_active ? 'Nonaktifkan produk' : 'Aktifkan produk'}
          iconLeft={<Power className="h-3 w-3" aria-hidden="true" />}
        >
          {isBusy ? '...' : product.is_active ? 'Off' : 'On'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(product)}
          iconLeft={<Pencil className="h-3 w-3" aria-hidden="true" />}
        >
          Edit
        </Button>
      </div>
    )
  }

  const columns = useMemo<readonly DataTableColumn<AdminProduct>[]>(
    () => [
      {
        key: 'name',
        header: 'Produk',
        className: 'max-w-[190px]',
        render: (product) => (
          <div className={cn('min-w-0 space-y-1', !product.is_active && 'opacity-65')}>
            <div className="line-clamp-2 text-xs font-semibold leading-snug text-foreground sm:text-sm">{product.name}</div>
            <div className="flex flex-wrap items-center gap-1.5">
              {product.brand && (
                <Badge size="sm" variant="purple">
                  {product.brand}
                </Badge>
              )}
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {formatWibShortDate(product.updated_at)}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: 'category',
        header: 'Kategori',
        className: 'max-w-[150px]',
        render: (product) => (
          <div className="space-y-1.5">
            <Badge size="sm" variant="neutral">
              {product.category}
            </Badge>
            <div className="flex flex-wrap gap-1">
              {product.skin_type_fit.slice(0, 3).map((fit) => (
                <span
                  key={`${product.id}-fit-${fit}`}
                  className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {fit.toLowerCase() === 'all' ? 'Semua' : getSkinTypeLabel(fit, { short: true })}
                </span>
              ))}
              {product.skin_type_fit.length > 3 && (
                <span className="text-[10px] font-semibold text-muted-foreground">
                  +{product.skin_type_fit.length - 3}
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'ingredients',
        header: 'Bahan Utama',
        className: 'max-w-[155px]',
        render: (product) => (
          <div className="flex flex-wrap gap-1">
            {product.key_ingredients.length === 0 ? (
              <span className="text-xs text-muted-foreground">Belum diisi</span>
            ) : (
              product.key_ingredients.slice(0, 3).map((ing) => (
                <Badge key={`${product.id}-ing-${ing}`} size="sm" variant="teal">
                  {ing}
                </Badge>
              ))
            )}
            {product.key_ingredients.length > 3 && (
              <span className="text-[11px] font-semibold text-muted-foreground">
                +{product.key_ingredients.length - 3}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'listing',
        header: 'Listing',
        align: 'center',
        render: (product) => {
          const listingMeta = getListingTypeMeta(product.listing_type)
          return (
            <div className="inline-flex flex-col items-center gap-1">
              <Badge size="sm" variant={mapListingVariant(listingMeta.badgeClass)}>
                {listingMeta.label}
              </Badge>
              {product.sponsor_weight > 0 && (
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  bobot: {product.sponsor_weight}
                </span>
              )}
            </div>
          )
        },
      },
      {
        key: 'price',
        header: 'Harga',
        numeric: true,
        className: 'whitespace-nowrap text-xs font-medium',
        render: (product) => product.price_estimate || '—',
      },
      {
        key: 'status',
        header: 'Status',
        align: 'center',
        render: (product) => {
          const safeMarketplaceUrl = getSafeHttpUrl(product.marketplace_url)
          const hasUnsafeUrl = Boolean(product.marketplace_url?.trim()) && !safeMarketplaceUrl
          return (
            <div className="inline-flex flex-col items-center gap-1">
              <Badge size="sm" variant={product.is_active ? 'teal' : 'neutral'}>
                {product.is_active ? 'Aktif' : 'Nonaktif'}
              </Badge>
              {hasUnsafeUrl && (
                <span className="text-[10px] font-semibold text-destructive">URL tidak aman</span>
              )}
            </div>
          )
        },
      },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        className: 'whitespace-nowrap',
        render: renderActions,
      },
    ],
    [togglingId, onEdit, onToggleActive]
  )

  return (
    <Card size="none" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Package className="h-[18px] w-[18px] text-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Katalog Produk (<span className="tabular-nums">{products.length}</span> dari{' '}
            <span className="tabular-nums">{totalCount}</span>)
          </h2>
        </div>
        <span className="text-xs text-muted-foreground">Maks. 200 produk terbaru</span>
      </div>

      <div className="p-4">
        <DataTable
          caption="Katalog produk rekomendasi"
          columns={columns}
          data={products}
          rowKey={(p) => p.id}
          loading={isLoading && products.length === 0}
          emptyState={
            searchQuery.trim()
              ? 'Tidak ada produk yang cocok dengan filter dan pencarian.'
              : 'Belum ada produk terdaftar di katalog.'
          }
          mobileCardRender={(product) => {
            const listingMeta = getListingTypeMeta(product.listing_type)
            return (
              <div className={cn('space-y-3', !product.is_active && 'opacity-70')}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-bold text-foreground">{product.name}</div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {product.brand && (
                        <Badge size="sm" variant="purple">
                          {product.brand}
                        </Badge>
                      )}
                      <Badge size="sm" variant="neutral">
                        {product.category}
                      </Badge>
                    </div>
                  </div>
                  <Badge size="sm" variant={product.is_active ? 'teal' : 'neutral'}>
                    {product.is_active ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </div>

                {product.key_ingredients.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {product.key_ingredients.slice(0, 4).map((ing) => (
                      <Badge key={`${product.id}-m-ing-${ing}`} size="sm" variant="teal">
                        {ing}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 px-3 py-2 text-xs">
                  <Badge size="sm" variant={mapListingVariant(listingMeta.badgeClass)}>
                    {listingMeta.label}
                  </Badge>
                  <span className="font-semibold text-foreground tabular-nums">
                    {product.price_estimate || '—'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {renderActions(product)}
                </div>
              </div>
            )
          }}
        />
      </div>
    </Card>
  )
}
