import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  EyeOff,
  FileCode,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Shield,
  X,
} from 'lucide-react'
import { HandbookEntryList } from '@/components/admin/handbook/HandbookEntryList'
import { HandbookDeleteModal, HandbookEditorModal } from '@/components/admin/handbook/HandbookModals'
import { HANDBOOK_CATEGORIES, type HandbookStatusFilter } from '@/components/admin/handbook/types'
import { useAdminHandbook } from '@/hooks/useAdminHandbook'
import '@/styles/admin-handbook.css'

export default function AdminHandbookPage() {
  const {
    filteredEntries,
    metrics,
    promptPreview,
    isLoading,
    isSaving,
    isDeleting,
    togglingId,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    statusFilter,
    setStatusFilter,
    isEditing,
    setIsEditing,
    form,
    setForm,
    feedback,
    modalError,
    showPromptPreview,
    setShowPromptPreview,
    entryToDelete,
    setEntryToDelete,
    startNew,
    startEdit,
    handleTogglePublish,
    handleSave,
    confirmDelete,
    reload,
  } = useAdminHandbook()

  return (
    <div className="admin-page-container admin-handbook-page cluv-animate-fade">
      <div className="admin-page-header">
        <div>
          <div className="admin-header-title-row">
            <div className="admin-header-icon-wrap">
              <BookMarked size={22} />
            </div>
            <div>
              <div className="cluv-badge is-teal is-sm ahb-eyebrow-badge">
                <BookMarked size={12} /> AI Ontology &amp; Anti-Halusinasi
              </div>
              <h1 className="admin-page-title">Buku Panduan Fitur Skincluv</h1>
            </div>
          </div>
          <p className="admin-page-subtitle">
            Ontologi produk internal untuk mencegah halusinasi scope pada Skinsistant AI (RFC 013
            &amp; Invarian 15).
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={() => setShowPromptPreview((v) => !v)}
            title="Lihat simulasi prompt injeksi"
          >
            <FileCode size={14} />
            <span>{showPromptPreview ? 'Sembunyikan Prompt' : 'Simulasi Prompt LLM'}</span>
          </button>
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={() => void reload()}
            disabled={isLoading}
            title="Segarkan data"
          >
            <RefreshCw size={14} className={isLoading ? 'cluv-animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
          <button type="button" className="cluv-btn is-primary is-sm" onClick={startNew}>
            <Plus size={15} />
            <span>Tambah Entri</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`cluv-alert ahb-section-gap ${
            feedback.type === 'success' ? 'is-success' : 'is-danger'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          <span className="ahb-alert-text">{feedback.message}</span>
        </div>
      )}

      {showPromptPreview && (
        <div className="cluv-card ahb-prompt-card ahb-section-gap">
          <div className="ahb-prompt-header">
            <div className="ahb-prompt-title-row">
              <Shield size={16} className="ahb-prompt-icon" />
              <span className="ahb-prompt-title">
                Simulasi Injeksi System Prompt (RFC 013 Handbook Context)
              </span>
            </div>
            <span className="ahb-prompt-hint">
              Hanya entri dengan status &quot;Aktif&quot; yang diinjeksi ke AI
            </span>
          </div>
          <pre className="admin-handbook-code-block">{promptPreview}</pre>
        </div>
      )}

      <div className="cluv-stat-grid cols-4 ahb-section-gap">
        <div className="cluv-stat-card">
          <div className="cluv-card-icon-wrap is-teal ahb-stat-icon">
            <BookMarked size={18} />
          </div>
          <div className="cluv-stat-label">Total Entri</div>
          <div className="cluv-stat-value cluv-tabular-nums">{metrics.total}</div>
          <div className="cluv-stat-subtext">Katalog ontologi produk</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-card-icon-wrap is-teal ahb-stat-icon">
            <CheckCircle2 size={18} />
          </div>
          <div className="cluv-stat-label">Aktif Di AI</div>
          <div className="cluv-stat-value cluv-tabular-nums">{metrics.published}</div>
          <div className="cluv-stat-subtext">Terinjeksi ke Skinsistant AI</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-card-icon-wrap is-neutral ahb-stat-icon">
            <EyeOff size={18} />
          </div>
          <div className="cluv-stat-label">Entri Draft</div>
          <div className="cluv-stat-value cluv-tabular-nums">{metrics.drafts}</div>
          <div className="cluv-stat-subtext">Tersimpan nonaktif</div>
        </div>

        <div className="cluv-stat-card">
          <div className="cluv-card-icon-wrap is-gold ahb-stat-icon">
            <Layers size={18} />
          </div>
          <div className="cluv-stat-label">Kategori</div>
          <div className="cluv-stat-value cluv-tabular-nums">{metrics.categories}</div>
          <div className="cluv-stat-subtext">Taksonomi terdefinisi</div>
        </div>
      </div>

      <div className="cluv-card ahb-filter-card ahb-section-gap">
        <div className="ahb-filter-bar">
          <div className="admin-handbook-search-wrap">
            <Search size={16} className="admin-handbook-search-icon" />
            <input
              type="text"
              placeholder="Cari fitur, slug, definisi, atau apa itu bukan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-handbook-search-input"
              aria-label="Cari entri buku panduan"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="admin-handbook-clear-btn"
                aria-label="Bersihkan pencarian"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="ahb-filter-selects">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="admin-select ahb-select-cat"
              aria-label="Filter kategori panduan"
            >
              <option value="all">Semua Kategori</option>
              {Object.entries(HANDBOOK_CATEGORIES).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as HandbookStatusFilter)}
              className="admin-select ahb-select-status"
              aria-label="Filter status publikasi panduan"
            >
              <option value="all">Semua Status</option>
              <option value="published">Hanya Aktif</option>
              <option value="draft">Hanya Draft</option>
            </select>
          </div>
        </div>
      </div>

      <HandbookEntryList
        entries={filteredEntries}
        isLoading={isLoading}
        togglingId={togglingId}
        onTogglePublish={(entry) => void handleTogglePublish(entry)}
        onEdit={startEdit}
        onRequestDelete={setEntryToDelete}
      />

      <HandbookEditorModal
        isOpen={isEditing}
        form={form}
        isSaving={isSaving}
        modalError={modalError}
        onChange={setForm}
        onSubmit={(e) => void handleSave(e)}
        onClose={() => setIsEditing(false)}
      />

      <HandbookDeleteModal
        entry={entryToDelete}
        isDeleting={isDeleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => setEntryToDelete(null)}
      />
    </div>
  )
}
