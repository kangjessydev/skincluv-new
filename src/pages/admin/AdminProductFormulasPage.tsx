import { Coins, FlaskConical, RefreshCw, Search, ShieldCheck, X, Zap } from 'lucide-react'
import {
  FormulaDeleteModal,
  FormulaDetailModal,
  FormulaEditModal,
} from '@/components/admin/formulas/FormulaModals'
import { FormulaFeedbackIcon, FormulasTable } from '@/components/admin/formulas/FormulasTable'
import type { FormulaVerifiedFilter } from '@/components/admin/formulas/types'
import { useAdminProductFormulas } from '@/hooks/useAdminProductFormulas'
import '@/styles/admin-product-formulas.css'

export default function AdminProductFormulasPage() {
  const f = useAdminProductFormulas()
  const hasFilter =
    Boolean(f.searchQuery.trim()) || f.categoryFilter !== 'all' || f.verifiedFilter !== 'all'

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div>
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap is-rose">
              <FlaskConical size={22} />
            </div>
            <h1 className="admin-page-title">Database Formula Skincare &amp; Semantic Cache</h1>
          </div>
          <p className="admin-page-subtitle">
            Katalog formula produk terindeks dari Analisis Komposisi untuk menghemat token AI dan
            mempercepat evaluasi komposisi berulang.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            onClick={() => void f.reload()}
            disabled={f.isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw size={14} className={f.isLoading ? 'cluv-animate-spin' : ''} /> Segarkan
          </button>
        </div>
      </div>

      {f.feedback && (
        <div
          className={`cluv-alert cluv-mb-4 ${
            f.feedback.type === 'success' ? 'is-success' : 'is-danger'
          }`}
        >
          <FormulaFeedbackIcon type={f.feedback.type} />
          <span>{f.feedback.message}</span>
        </div>
      )}

      <div className="cluv-stat-grid cols-4">
        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-rose">
            <FlaskConical size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Formula Terdaftar</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {f.metrics.totalFormulas.toLocaleString('id-ID')} formula
            </div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-teal">
            <Zap size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Total Hit Cache</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {f.metrics.totalHits.toLocaleString('id-ID')} kali
            </div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <Coins size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Estimasi Token Terhemat</div>
            <div className="cluv-stat-value cluv-tabular-nums apf-stat-val-teal">
              {f.metrics.tokensSaved.toLocaleString('id-ID')} token
            </div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-neutral">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Cache Reuse &amp; Verifikasi</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {f.metrics.reusedFormulas.toLocaleString('id-ID')}{' '}
              <span className="apf-stat-sub">({f.metrics.verifiedCount} terverifikasi)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="cluv-card apf-search-card">
        <div className="apf-search-wrap">
          <Search size={16} className="apf-search-icon" />
          <input
            type="text"
            placeholder="Cari nama produk, brand, kategori, atau bahan terdaftar..."
            value={f.searchQuery}
            onChange={(e) => f.setSearchQuery(e.target.value)}
            className="apf-search-input"
            aria-label="Cari formula produk skincare"
          />
          {f.searchQuery && (
            <button
              type="button"
              onClick={() => f.setSearchQuery('')}
              className="cluv-link is-muted"
              aria-label="Bersihkan pencarian formula"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="apf-filter-controls">
          <select
            value={f.categoryFilter}
            onChange={(e) => f.setCategoryFilter(e.target.value)}
            className="apf-filter-select"
            aria-label="Filter kategori produk formula"
          >
            <option value="all">Semua Kategori</option>
            {f.categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={f.verifiedFilter}
            onChange={(e) => f.setVerifiedFilter(e.target.value as FormulaVerifiedFilter)}
            className="apf-filter-select"
            aria-label="Filter status verifikasi formula"
          >
            <option value="all">Semua Verifikasi</option>
            <option value="verified">Hanya Terverifikasi</option>
            <option value="unverified">Belum Terverifikasi</option>
          </select>
        </div>
      </div>

      <FormulasTable
        formulas={f.filtered}
        isLoading={f.isLoading}
        togglingId={f.togglingId}
        hasFilter={hasFilter}
        onToggleVerified={(item) => void f.handleToggleVerified(item)}
        onSelect={f.setSelectedFormula}
        onEdit={f.startEdit}
        onRequestDelete={f.setFormulaToDelete}
      />

      <FormulaDetailModal
        formula={f.selectedFormula}
        copiedHash={f.copiedHash}
        onCopyHash={(hash) => void f.copyHash(hash)}
        onClose={() => f.setSelectedFormula(null)}
      />

      <FormulaEditModal
        isOpen={f.isEditingModalOpen}
        form={f.editingFormula}
        isSaving={f.isSaving}
        modalError={f.modalError}
        onChange={f.setEditingFormula}
        onSubmit={(e) => void f.handleSaveEdit(e)}
        onClose={f.closeEditModal}
      />

      <FormulaDeleteModal
        formula={f.formulaToDelete}
        isDeleting={f.isDeleting}
        onConfirm={() => void f.confirmDelete()}
        onClose={() => f.setFormulaToDelete(null)}
      />
    </div>
  )
}
