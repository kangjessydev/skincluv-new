import { AlertCircle, ShieldAlert, Trash2, X } from 'lucide-react'
import { HANDBOOK_CATEGORIES, type HandbookEntry, type HandbookFormState } from './types'

interface HandbookEditorModalProps {
  isOpen: boolean
  form: HandbookFormState
  isSaving: boolean
  modalError: string | null
  onChange: (next: HandbookFormState) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function HandbookEditorModal({
  isOpen,
  form,
  isSaving,
  modalError,
  onChange,
  onSubmit,
  onClose,
}: HandbookEditorModalProps) {
  if (!isOpen) return null

  const isEditMode = Boolean(form.id)

  return (
    <div className="cluv-modal-overlay" onClick={() => !isSaving && onClose()}>
      <div
        className="cluv-modal-box is-lg ahb-editor-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ahb-editor-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="ahb-editor-modal-title" className="cluv-modal-title">
              {isEditMode ? 'Edit Entri Panduan' : 'Tambah Entri Panduan Baru'}
            </h2>
            <p className="ahb-modal-subtitle">
              Invarian 15: hindari mencantumkan harga nominal Rupiah, angka AI Credits, atau kuota
              statis di dalam prosa.
            </p>
          </div>
          <button
            type="button"
            className="cluv-modal-close-btn"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup modal editor panduan"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="ahb-modal-form">
          <div className="cluv-modal-body ahb-modal-body">
            {modalError && (
              <div className="cluv-alert is-danger">
                <AlertCircle size={18} />
                <span>{modalError}</span>
              </div>
            )}

            <div className="ahb-invariant-note">
              <ShieldAlert size={16} className="ahb-invariant-icon" />
              <span>
                Nilai harga paket &amp; biaya fitur dibaca otomatis dari database (
                <code>subscription_tiers</code> / <code>ai_features</code>).
              </span>
            </div>

            <div className="admin-grid-2col">
              <div>
                <label htmlFor="ahb-canonical-name" className="ahb-field-label">
                  Nama Kanonikal Fitur <span className="ahb-required-mark">*</span>
                </label>
                <input
                  id="ahb-canonical-name"
                  type="text"
                  required
                  placeholder="misal: Misi Glow & Reward"
                  value={form.canonical_name}
                  onChange={(e) => onChange({ ...form, canonical_name: e.target.value })}
                  className="admin-input"
                />
              </div>

              <div>
                <label htmlFor="ahb-slug" className="ahb-field-label">
                  Slug Identifikasi {isEditMode ? '(Dikunci)' : '(Unik)'}{' '}
                  <span className="ahb-required-mark">*</span>
                </label>
                <input
                  id="ahb-slug"
                  type="text"
                  required
                  disabled={isEditMode}
                  placeholder="misal: misi_glow"
                  value={form.slug}
                  onChange={(e) => onChange({ ...form, slug: e.target.value })}
                  aria-describedby={isEditMode ? 'ahb-slug-lock-hint' : undefined}
                  className="admin-input"
                />
                {isEditMode && (
                  <p id="ahb-slug-lock-hint" className="ahb-field-hint">
                    Slug tidak dapat diubah setelah dibuat agar rujukan konteks AI tetap konsisten.
                  </p>
                )}
              </div>
            </div>

            <div className="admin-grid-2col">
              <div>
                <label htmlFor="ahb-category" className="ahb-field-label">
                  Kategori <span className="ahb-required-mark">*</span>
                </label>
                <select
                  id="ahb-category"
                  value={form.category}
                  onChange={(e) => onChange({ ...form, category: e.target.value })}
                  className="admin-select"
                >
                  {Object.entries(HANDBOOK_CATEGORIES).map(([key, cfg]) => (
                    <option key={key} value={key}>
                      {cfg.label} ({key})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ahb-aliases" className="ahb-field-label">
                  Sinonim / Aliases (Pisahkan koma)
                </label>
                <input
                  id="ahb-aliases"
                  type="text"
                  placeholder="misal: misi, tugas harian, reward credits"
                  value={form.aliases}
                  onChange={(e) => onChange({ ...form, aliases: e.target.value })}
                  className="admin-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ahb-description" className="ahb-field-label">
                Deskripsi Resmi Fitur <span className="ahb-required-mark">*</span>
              </label>
              <textarea
                id="ahb-description"
                rows={3}
                required
                placeholder="Jelaskan fungsi, tujuan, dan mekanisme fitur tanpa menyebut harga/kuota hardcoded..."
                value={form.description}
                onChange={(e) => onChange({ ...form, description: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="ahb-what-it-is-not" className="ahb-anti-field-label">
                APA ITU BUKAN (PENTING - Anti-Halusinasi AI){' '}
                <span className="ahb-required-mark">*</span>
              </label>
              <textarea
                id="ahb-what-it-is-not"
                rows={2}
                required
                placeholder="misal: Bukan produk skincare, bukan pengganti konsultasi dokter."
                value={form.what_it_is_not}
                onChange={(e) => onChange({ ...form, what_it_is_not: e.target.value })}
                className="input-field ahb-anti-textarea"
              />
            </div>

            <div>
              <label htmlFor="ahb-workflow" className="ahb-field-label">
                Alur Pengguna (Workflow / User Journey)
              </label>
              <input
                id="ahb-workflow"
                type="text"
                placeholder="misal: Buka tab Misi -> Jalankan aktivitas -> Klaim reward AI Credits"
                value={form.workflow}
                onChange={(e) => onChange({ ...form, workflow: e.target.value })}
                className="admin-input"
              />
            </div>

            <div className="ahb-checkbox-row">
              <input
                type="checkbox"
                id="ahb-is-published"
                checked={form.is_published}
                onChange={(e) => onChange({ ...form, is_published: e.target.checked })}
                className="ahb-checkbox-input"
              />
              <label htmlFor="ahb-is-published" className="ahb-checkbox-label">
                Publikasikan ke Injeksi Prompt AI (Skinsistant AI akan langsung membaca entri ini)
              </label>
            </div>
          </div>

          <div className="ahb-modal-footer">
            <button
              type="button"
              className="cluv-btn is-outline is-sm"
              onClick={onClose}
              disabled={isSaving}
            >
              Batal
            </button>
            <button type="submit" className="cluv-btn is-primary is-sm" disabled={isSaving}>
              {isSaving ? 'Menyimpan...' : isEditMode ? 'Simpan Perubahan' : 'Tambahkan Entri'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface HandbookDeleteModalProps {
  entry: HandbookEntry | null
  isDeleting: boolean
  onConfirm: () => void
  onClose: () => void
}

export function HandbookDeleteModal({
  entry,
  isDeleting,
  onConfirm,
  onClose,
}: HandbookDeleteModalProps) {
  if (!entry) return null

  return (
    <div className="cluv-modal-overlay" onClick={() => !isDeleting && onClose()}>
      <div
        className="cluv-modal-box is-sm ahb-delete-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ahb-delete-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-body ahb-delete-body">
          <div className="ahb-delete-header">
            <div className="ahb-delete-icon-wrap">
              <Trash2 size={20} />
            </div>
            <div>
              <h3 id="ahb-delete-modal-title" className="ahb-delete-title">
                Hapus Entri Panduan
              </h3>
              <p className="ahb-delete-subtitle">Konfirmasi penghapusan permanen</p>
            </div>
          </div>

          <div className="ahb-delete-copy">
            Apakah Anda yakin ingin menghapus entri{' '}
            <strong>&quot;{entry.canonical_name}&quot;</strong> (<code>{entry.slug}</code>)? Entri
            ini tidak akan diinjeksi lagi ke Skinsistant AI.
          </div>
        </div>

        <div className="ahb-modal-footer">
          <button
            type="button"
            className="cluv-btn is-outline is-sm"
            onClick={onClose}
            disabled={isDeleting}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="cluv-btn is-primary is-sm ahb-btn-danger-fill"
          >
            <Trash2 size={14} />
            <span>{isDeleting ? 'Menghapus...' : 'Hapus Permanen'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
