import { AlertCircle, CheckCircle2, Package, Plus, RefreshCw, Search, Sparkles, X } from 'lucide-react'
import { Alert, Button } from '@/components/ui'
import { useAdminProducts } from '@/hooks/useAdminProducts'
import { ProductsTable } from './ProductsTable'
import { ProductEditorModal } from './ProductEditorModal'
import type { ProductListingFilter, ProductStatusFilter } from './types'
import '@/styles/admin-products.css'

export function AdminProductsPanel() {
  const state = useAdminProducts()

  return (
    <div className="cluv-flex-col cluv-gap-4">
      <div className="cluv-flex cluv-items-center cluv-justify-between cluv-gap-3 cluv-flex-wrap">
        <div>
          <h2 className="cluv-title-card cluv-m-0">Produk Rekomendasi Skincare</h2>
          <p className="cluv-caption cluv-text-muted cluv-m-0">
            Katalog produk untuk pencocokan bahan aktif pada Skin Assessment dan Skinsistant AI.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void state.loadProducts()}
            loading={state.isLoading}
            iconLeft={!state.isLoading ? <RefreshCw size={14} aria-hidden="true" /> : undefined}
          >
            Segarkan
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={state.openCreateModal}
            iconLeft={<Plus size={16} aria-hidden="true" />}
          >
            Produk Baru
          </Button>
        </div>
      </div>

      {state.feedback && (
        <Alert variant={state.feedback.type === 'success' ? 'success' : 'danger'}>
          {state.feedback.message}
        </Alert>
      )}

      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <Package size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="cluv-stat-label">Total Katalog</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.total.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Produk tersimpan di database</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-blue">
            <CheckCircle2 size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="cluv-stat-label">Produk Aktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.active.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Tampil di rekomendasi AI</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-neutral">
            <AlertCircle size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="cluv-stat-label">Nonaktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.inactive.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Disembunyikan dari hasil</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <Sparkles size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="cluv-stat-label">Affiliate &amp; Endorse</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.sponsored.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Mitra komersial terdaftar</div>
          </div>
        </div>
      </div>

      <div className="cluv-card ap-toolbar-card">
        <div className="ap-search-wrap">
          <Search size={16} className="ap-search-icon" aria-hidden="true" />
          <input
            type="text"
            aria-label="Cari produk rekomendasi"
            placeholder="Cari nama, brand, kategori, atau bahan…"
            value={state.searchQuery}
            onChange={(e) => state.setSearchQuery(e.target.value)}
            className="ap-search-input"
          />
          {state.searchQuery && (
            <button
              type="button"
              onClick={() => state.setSearchQuery('')}
              className="cluv-link is-muted ap-clear-btn"
              aria-label="Bersihkan pencarian produk"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          aria-label="Filter status produk"
          value={state.statusFilter}
          onChange={(e) => state.setStatusFilter(e.target.value as ProductStatusFilter)}
          className="admin-select admin-select-compact"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif Saja</option>
          <option value="inactive">Nonaktif Saja</option>
        </select>

        <select
          aria-label="Filter tipe listing"
          value={state.listingFilter}
          onChange={(e) => state.setListingFilter(e.target.value as ProductListingFilter)}
          className="admin-select admin-select-compact"
        >
          <option value="all">Semua Listing</option>
          <option value="organic">Organic</option>
          <option value="affiliate">Affiliate</option>
          <option value="endorse">Endorse</option>
        </select>
      </div>

      <ProductsTable
        products={state.filteredProducts}
        totalCount={state.products.length}
        searchQuery={state.searchQuery}
        isLoading={state.isLoading}
        togglingId={state.togglingId}
        onEdit={state.openEditModal}
        onToggleActive={(product) => void state.handleToggleActive(product)}
      />

      <ProductEditorModal
        isOpen={state.isModalOpen}
        form={state.form}
        formError={state.formError}
        isSaving={state.isSaving}
        onChange={state.setForm}
        onToggleSkinFit={state.toggleSkinFitTag}
        onSubmit={(e) => void state.handleSave(e)}
        onClose={state.closeModal}
      />
    </div>
  )
}
