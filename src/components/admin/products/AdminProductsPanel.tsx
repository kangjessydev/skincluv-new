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
import { Alert, Button, Card, Input, Select } from '@/components/ui'
import { useAdminProducts } from '@/hooks/useAdminProducts'
import { ProductsTable } from './ProductsTable'
import { ProductEditorModal } from './ProductEditorModal'
import type { ProductListingFilter, ProductStatusFilter } from './types'

export function AdminProductsPanel() {
  const state = useAdminProducts()

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Produk Rekomendasi Skincare</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Katalog produk referensi untuk pencocokan bahan aktif INCI dan Hosted Widget Skincluv.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void state.loadProducts()}
            loading={state.isLoading}
            iconLeft={!state.isLoading ? <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
          >
            Segarkan
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={state.openCreateModal}
            iconLeft={<Plus className="h-4 w-4" aria-hidden="true" />}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card size="sm" className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-line/70 bg-brand-soft text-brand-foreground"
          >
            <Package className="h-5 w-5" />
          </span>
          <div>
            <div className="text-xs font-semibold text-muted-foreground">Total Katalog</div>
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {state.metrics.total.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-muted-foreground">Produk tersimpan di database</div>
          </div>
        </Card>

        <Card size="sm" className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-info/25 bg-info-soft text-info"
          >
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <div className="text-xs font-semibold text-muted-foreground">Produk Aktif</div>
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {state.metrics.active.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-muted-foreground">Tampil di rekomendasi AI</div>
          </div>
        </Card>

        <Card size="sm" className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-muted-foreground"
          >
            <AlertCircle className="h-5 w-5" />
          </span>
          <div>
            <div className="text-xs font-semibold text-muted-foreground">Nonaktif</div>
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {state.metrics.inactive.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-muted-foreground">Disembunyikan dari hasil</div>
          </div>
        </Card>

        <Card size="sm" className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-line bg-gold-soft text-gold"
          >
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="text-xs font-semibold text-muted-foreground">
              Affiliate &amp; Endorse
            </div>
            <div className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {state.metrics.sponsored.toLocaleString('id-ID')}
            </div>
            <div className="text-xs text-muted-foreground">Mitra komersial terdaftar</div>
          </div>
        </Card>
      </div>

      <Card size="sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <Input
              type="text"
              aria-label="Cari produk rekomendasi"
              placeholder="Cari nama, brand, kategori, atau bahan…"
              value={state.searchQuery}
              onChange={(e) => state.setSearchQuery(e.target.value)}
              leadingIcon={<Search className="h-4 w-4" />}
              trailingIcon={
                state.searchQuery ? (
                  <button
                    type="button"
                    onClick={() => state.setSearchQuery('')}
                    aria-label="Bersihkan pencarian produk"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : undefined
              }
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select
              aria-label="Filter status produk"
              value={state.statusFilter}
              onChange={(e) => state.setStatusFilter(e.target.value as ProductStatusFilter)}
              className="md:w-44"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif Saja</option>
              <option value="inactive">Nonaktif Saja</option>
            </Select>

            <Select
              aria-label="Filter tipe listing"
              value={state.listingFilter}
              onChange={(e) => state.setListingFilter(e.target.value as ProductListingFilter)}
              className="md:w-44"
            >
              <option value="all">Semua Listing</option>
              <option value="organic">Organic</option>
              <option value="affiliate">Affiliate</option>
              <option value="endorse">Endorse</option>
            </Select>
          </div>
        </div>
      </Card>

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
