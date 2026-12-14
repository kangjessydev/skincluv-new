import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { useAdminTrainingDatasets } from '@/hooks/useAdminTrainingDatasets'
import { DatasetsTable } from '@/components/admin/training-datasets/DatasetsTable'
import { DatasetDetailModal } from '@/components/admin/training-datasets/DatasetDetailModal'
import {
  DatasetDeleteModal,
  DatasetExportModal,
} from '@/components/admin/training-datasets/DatasetActionModals'
import {
  FEATURE_FILTER_OPTIONS,
  TIER_FILTER_OPTIONS,
  type FeatureFilterValue,
  type TierFilterValue,
} from '@/components/admin/training-datasets/types'
import '@/styles/admin-training-datasets.css'

export default function AdminTrainingDatasetsPage() {
  const state = useAdminTrainingDatasets()

  return (
    <div className="admin-page-container cluv-animate-fade">
      <div className="admin-page-header">
        <div className="admin-page-header-title">
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap is-teal">
              <FileCode size={22} />
            </div>
            <h1 className="admin-page-title">Pusat Dataset &amp; Kalibrasi AI (Training Flywheel)</h1>
          </div>
          <p className="admin-page-subtitle">
            Repositori pasangan instruksi-jawaban terkurasi untuk kalibrasi prompt dan fine-tuning terbatas oleh Super Admin.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            onClick={() => void state.loadDatasets()}
            disabled={state.isLoading}
            className="cluv-btn is-outline is-sm"
          >
            <RefreshCw size={14} className={state.isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>

          <button
            type="button"
            onClick={state.openExportModal}
            disabled={state.filtered.length === 0}
            className="cluv-btn is-primary is-sm"
          >
            <Download size={15} />
            <span>Ekspor JSONL</span>
          </button>
        </div>
      </div>

      <div className="ad-uupdp-notice">
        <ShieldAlert size={18} className="cluv-text-gold cluv-flex-shrink-0" />
        <div className="ad-uupdp-text">
          <strong>Akses Tata Kelola Terbatas (UU PDP No. 27/2022):</strong> Halaman ini dibatasi hanya untuk <strong>Super Admin</strong> sampai pipeline de-identifikasi otomatis di server diaktifkan. Ekspor JSONL otomatis memblokir tier <code>candidate</code> serta menyamarkan pola email, telepon, NIK, dan signed URL bertoken.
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
            <FileCode size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Total Pasangan Training</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.total.toLocaleString('id-ID')} sampel
            </div>
            <div className="cluv-stat-subtext">Maks. 200 sampel terbaru</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-gold">
            <Star size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Gold Standard</div>
            <div className="cluv-stat-value cluv-tabular-nums ad-stat-gold">
              {state.metrics.gold.toLocaleString('id-ID')} sampel
            </div>
            <div className="cluv-stat-subtext">Siap fine-tuning terkurasi</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-blue">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Silver Standard</div>
            <div className="cluv-stat-value cluv-tabular-nums">
              {state.metrics.silver.toLocaleString('id-ID')} sampel
            </div>
            <div className="cluv-stat-subtext">Layak ekspor setelah review</div>
          </div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-stat-icon-wrap is-rose">
            <Sparkles size={20} />
          </div>
          <div>
            <div className="cluv-stat-label">Few-Shot Exemplars</div>
            <div className="cluv-stat-value cluv-tabular-nums ad-stat-teal">
              {state.metrics.exemplars.toLocaleString('id-ID')} contoh
            </div>
            <div className="cluv-stat-subtext">Aktif pada kalibrasi prompt</div>
          </div>
        </div>
      </div>

      <div className="cluv-card ad-toolbar-card">
        <div className="ad-search-wrap">
          <Search size={16} className="ad-search-icon" />
          <input
            type="text"
            aria-label="Cari dataset training"
            placeholder="Cari system prompt, input pengguna, atau tags..."
            value={state.searchQuery}
            onChange={(e) => state.setSearchQuery(e.target.value)}
            className="ad-search-input"
          />
          {state.searchQuery && (
            <button
              type="button"
              onClick={() => state.setSearchQuery('')}
              className="cluv-link is-muted"
              aria-label="Bersihkan pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          aria-label="Filter fitur AI"
          value={state.featureFilter}
          onChange={(e) => state.setFeatureFilter(e.target.value as FeatureFilterValue)}
          className="ad-filter-select"
        >
          {FEATURE_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter tier kualitas"
          value={state.tierFilter}
          onChange={(e) => state.setTierFilter(e.target.value as TierFilterValue)}
          className="ad-filter-select"
        >
          {TIER_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <DatasetsTable
        datasets={state.filtered}
        isLoading={state.isLoading}
        updatingId={state.updatingId}
        onSelect={state.openDetailModal}
        onToggleExemplar={(item) => void state.handleToggleExemplar(item)}
        onRequestDelete={state.setDeleteTarget}
      />

      <DatasetDetailModal
        dataset={state.selectedDataset}
        scoreDraft={state.scoreDraft}
        tagsDraft={state.tagsDraft}
        detailError={state.detailError}
        copiedResponse={state.copiedResponse}
        isMutating={state.isMutating}
        onScoreChange={state.setScoreDraft}
        onTagsChange={state.setTagsDraft}
        onUpdateTier={(id, tier) => void state.handleUpdateTier(id, tier)}
        onToggleExemplar={(item) => void state.handleToggleExemplar(item)}
        onSaveMetadata={(e) => void state.handleSaveMetadata(e)}
        onCopyResponse={() => void state.handleCopyResponse()}
        onRequestDelete={state.setDeleteTarget}
        onClose={state.closeDetailModal}
      />

      <DatasetExportModal
        isOpen={state.isExportModalOpen}
        preview={state.exportPreview}
        consentChecked={state.exportConsentChecked}
        isMutating={state.isMutating}
        onToggleConsent={state.setExportConsentChecked}
        onConfirm={() => void state.handleConfirmExport()}
        onClose={state.closeExportModal}
      />

      <DatasetDeleteModal
        target={state.deleteTarget}
        isMutating={state.isMutating}
        onConfirm={() => void state.handleConfirmDelete()}
        onClose={() => !state.isMutating && state.setDeleteTarget(null)}
      />
    </div>
  )
}
