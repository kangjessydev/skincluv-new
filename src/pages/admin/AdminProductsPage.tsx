import {
  AlertCircle,
  CheckCircle2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useAdminProducts } from '@/hooks/useAdminProducts'
import { ProductsTable } from '@/components/admin/products/ProductsTable'
import { ProductEditorModal } from '@/components/admin/products/ProductEditorModal'
import type {
  ProductListingFilter,
  ProductStatusFilter,
} from '@/components/admin/products/types'
import '@/styles/admin-products.css'

export default function AdminProductsPage() {
  const state = useAdminProducts()

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap is-teal">
              <Package size={22} />
            </div>
            <h1 className="admin-page-title">Produk Rekomendasi Skincare</h1>
          </div>
          <p className="admin-page-subtitle">
            Katalog produk untuk pencocokan bahan aktif pada fitur Skin Assessment dan Skinsistant AI.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            onClick={() => void state.loadProducts()}
            disabled={state.isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw size={14} className={state.isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>

          <button type="button" onClick={state.openCreateModal} className="cluv-btn is-primary is-sm">
            <Plus size={16} />
            <span>Produk Baru</span>
          </button>
        </div>
      </div>

      {state.feedback && (
        <div
          className={`cluv-alert ${state.feedback.type === 'success' ? 'is-success' : 'is-danger'} cluv-mb-4`}
          role="status"
        >
          <div className="cluv-alert-icon">
            {state.feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          </div>
          <div className="cluv-alert-content">
            <p className="cluv-alert-message">{state.feedback.message}</p>
          </div>
        </div>
      )}

      <div className="cluv-stat-grid cols-4 cluv-mb-5">
        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <Package size={20} />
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
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Produk Aktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.active.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Masuk matching engine AI</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-neutral">
            <AlertCircle size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Nonaktif</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.inactive.toLocaleString('id-ID')}
            </div>
            <div className="cluv-stat-subtext">Tersembunyi dari rekomendasi</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <Sparkles size={20} />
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
          <Search size={16} className="ap-search-icon" />
          <input
            type="text"
            aria-label="Cari produk rekomendasi"
            placeholder="Cari nama produk, brand, kategori, tipe kulit, atau bahan..."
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
              <X size={14} />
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
