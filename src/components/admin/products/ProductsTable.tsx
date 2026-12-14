import { ExternalLink, Image as ImageIcon, Package, Pencil, Power, RefreshCw } from 'lucide-react'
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

export function ProductsTable({
  products,
  totalCount,
  searchQuery,
  isLoading,
  togglingId,
  onEdit,
  onToggleActive,
}: ProductsTableProps) {
  return (
    <div className="cluv-card admin-table-card-body">
      <div className="ap-table-header">
        <div className="ap-table-heading">
          <Package size={18} className="cluv-text-teal" />
          <h2 className="ap-table-title">
            Katalog Produk (<span className="cluv-tabular-nums">{products.length}</span> dari{' '}
            <span className="cluv-tabular-nums">{totalCount}</span>)
          </h2>
        </div>
        <span className="ap-table-meta">Maks. 200 produk terbaru</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Produk &amp; Brand</th>
              <th>Kategori &amp; Kecocokan Kulit</th>
              <th>Bahan Utama</th>
              <th className="admin-th-center">Listing</th>
              <th>Estimasi Harga</th>
              <th className="admin-th-center">Status</th>
              <th className="admin-th-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && products.length === 0 ? (
              <tr>
                <td colSpan={7} className="admin-loading-cell">
                  <RefreshCw size={22} className="cluv-animate-spin ap-spin-icon" />
                  <div>Memuat katalog produk rekomendasi...</div>
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="admin-empty-cell">
                  {searchQuery.trim()
                    ? 'Tidak ada produk yang cocok dengan filter dan pencarian.'
                    : 'Belum ada produk terdaftar di katalog.'}
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const listingMeta = getListingTypeMeta(product.listing_type)
                const safeMarketplaceUrl = getSafeHttpUrl(product.marketplace_url)
                const safeImageUrl = getSafeHttpUrl(product.image_url)
                const hasUnsafeMarketplaceUrl = Boolean(product.marketplace_url?.trim()) && !safeMarketplaceUrl
                const isBusy = togglingId === product.id

                return (
                  <tr
                    key={product.id}
                    className={`admin-table-row ${product.is_active ? '' : 'is-inactive'}`}
                  >
                    <td>
                      <div className="ap-product-name">{product.name}</div>
                      <div className="ap-product-subrow">
                        {product.brand && (
                          <span className="cluv-badge is-purple is-sm">{product.brand}</span>
                        )}
                        <span className="admin-td-muted cluv-tabular-nums">
                          {formatWibShortDate(product.updated_at)}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span className="cluv-badge is-neutral is-sm">{product.category}</span>
                      <div className="ap-fit-list">
                        {product.skin_type_fit.slice(0, 3).map((fit) => (
                          <span key={`${product.id}-fit-${fit}`} className="ap-fit-pill">
                            {fit.toLowerCase() === 'all' ? 'Semua' : getSkinTypeLabel(fit, { short: true })}
                          </span>
                        ))}
                        {product.skin_type_fit.length > 3 && (
                          <span className="ap-more-count">+{product.skin_type_fit.length - 3}</span>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="ap-ingredient-list">
                        {product.key_ingredients.length === 0 ? (
                          <span className="admin-td-muted">Belum diisi</span>
                        ) : (
                          product.key_ingredients.slice(0, 3).map((ing) => (
                            <span key={`${product.id}-ing-${ing}`} className="cluv-badge is-teal is-sm">
                              {ing}
                            </span>
                          ))
                        )}
                        {product.key_ingredients.length > 3 && (
                          <span className="ap-more-count">+{product.key_ingredients.length - 3}</span>
                        )}
                      </div>
                    </td>

                    <td className="admin-td-center">
                      <span className={`cluv-badge ${listingMeta.badgeClass} is-sm`}>
                        {listingMeta.label}
                      </span>
                      {product.sponsor_weight > 0 && (
                        <span className="ap-weight-hint cluv-tabular-nums">
                          bobot: {product.sponsor_weight}
                        </span>
                      )}
                    </td>

                    <td className="ap-price-cell cluv-tabular-nums">
                      {product.price_estimate || '—'}
                    </td>

                    <td className="admin-td-center">
                      <span className={`cluv-badge ${product.is_active ? 'is-teal' : 'is-neutral'} is-sm`}>
                        {product.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                      {hasUnsafeMarketplaceUrl && (
                        <div className="ap-unsafe-url-note">URL tidak aman</div>
                      )}
                    </td>

                    <td className="admin-td-right">
                      <div className="admin-inline-actions">
                        {safeImageUrl && (
                          <a
                            href={safeImageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Lihat gambar ${product.name}`}
                            title="Buka URL Gambar Produk"
                            className="cluv-btn is-outline is-sm admin-btn-compact"
                          >
                            <ImageIcon size={12} />
                          </a>
                        )}
                        {safeMarketplaceUrl && (
                          <a
                            href={safeMarketplaceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Buka tautan marketplace ${product.name}`}
                            title="Buka Link Marketplace"
                            className="cluv-btn is-outline is-sm admin-btn-compact"
                          >
                            <ExternalLink size={12} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleActive(product)}
                          disabled={isBusy || Boolean(togglingId)}
                          className="cluv-btn is-outline is-sm admin-btn-compact"
                          title={product.is_active ? 'Nonaktifkan produk' : 'Aktifkan produk'}
                        >
                          <Power size={12} />
                          <span>{isBusy ? '...' : product.is_active ? 'Off' : 'On'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          className="cluv-btn is-outline is-sm admin-btn-compact"
                        >
                          <Pencil size={12} />
                          <span>Edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
