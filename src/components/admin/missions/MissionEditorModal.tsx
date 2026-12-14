import { AlertCircle, Save, Target, X } from 'lucide-react'
import {
  MISSION_ACTION_OPTIONS,
  MISSION_TYPE_OPTIONS,
  type MissionFormState,
  type MissionType,
} from './types'

interface MissionEditorModalProps {
  isOpen: boolean
  form: MissionFormState
  formError: string | null
  isSaving: boolean
  onChange: React.Dispatch<React.SetStateAction<MissionFormState>>
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

export function MissionEditorModal({
  isOpen,
  form,
  formError,
  isSaving,
  onChange,
  onSubmit,
  onClose,
}: MissionEditorModalProps) {
  if (!isOpen) return null

  const hasCustomAction =
    Boolean(form.action) && !MISSION_ACTION_OPTIONS.some((opt) => opt.value === form.action)

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content admin-modal-box-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="am-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <div className="cluv-card-icon-wrap is-teal">
              <Target size={18} />
            </div>
            <div>
              <h2 id="am-modal-title" className="cluv-modal-title">
                {form.id ? 'Edit Konfigurasi Misi' : 'Tambah Misi Glow Baru'}
              </h2>
              <p className="cluv-modal-subtitle">
                Atur trigger event backend (`metadata.action`), target progres, dan reward AI Credits.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal misi"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="am-modal-form">
          <div className="cluv-modal-body">
            {formError && (
              <div className="cluv-alert is-danger" role="alert">
                <div className="cluv-alert-icon">
                  <AlertCircle size={18} />
                </div>
                <div className="cluv-alert-content">
                  <p className="cluv-alert-message">{formError}</p>
                </div>
              </div>
            )}

            <div className="admin-grid-2col">
              <div>
                <label htmlFor="am-slug" className="admin-field-label">
                  Slug Unik <span className="am-req-mark">*</span>
                </label>
                <input
                  id="am-slug"
                  type="text"
                  placeholder="misal: daily_face_scan"
                  value={form.slug}
                  onChange={(e) => onChange((prev) => ({ ...prev, slug: e.target.value }))}
                  disabled={Boolean(form.id)}
                  className={`admin-input ${form.id ? 'am-input-locked' : ''}`}
                  required={!form.id}
                />
                <span className="admin-field-help">
                  {form.id
                    ? 'Slug bersifat permanen sebagai anchor klaim backend.'
                    : 'Huruf kecil, angka, garis bawah (_), atau strip (-).'}
                </span>
              </div>

              <div>
                <label htmlFor="am-name" className="admin-field-label">
                  Nama Misi <span className="am-req-mark">*</span>
                </label>
                <input
                  id="am-name"
                  type="text"
                  placeholder="misal: Skin Assessment Harian"
                  value={form.name}
                  onChange={(e) => onChange((prev) => ({ ...prev, name: e.target.value }))}
                  className="admin-input"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="am-description" className="admin-field-label">
                Deskripsi Misi
              </label>
              <textarea
                id="am-description"
                rows={2}
                placeholder="Instruksi singkat misi yang tampil kepada pengguna..."
                value={form.description}
                onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
                className="input-field"
              />
            </div>

            <div className="admin-grid-2col">
              <div>
                <label htmlFor="am-type" className="admin-field-label">
                  Tipe Misi
                </label>
                <select
                  id="am-type"
                  value={form.type}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, type: e.target.value as MissionType }))
                  }
                  className="admin-select"
                >
                  {MISSION_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="am-action" className="admin-field-label">
                  Trigger Backend (`metadata.action`)
                </label>
                <select
                  id="am-action"
                  value={form.action}
                  onChange={(e) => onChange((prev) => ({ ...prev, action: e.target.value }))}
                  className="admin-select"
                >
                  {MISSION_ACTION_OPTIONS.map((opt) => (
                    <option key={opt.value || 'manual'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {hasCustomAction && (
                    <option value={form.action}>{form.action} (Custom)</option>
                  )}
                </select>
                <span className="admin-field-help">
                  Menentukan event RPC progres otomatis dan tautan tombol di halaman Misi Glow.
                </span>
              </div>
            </div>

            <div className={form.type === 'streak' ? 'admin-grid-4col' : 'admin-grid-3col'}>
              <div>
                <label htmlFor="am-reward" className="admin-field-label">
                  Reward AI Credits <span className="am-req-mark">*</span>
                </label>
                <input
                  id="am-reward"
                  type="number"
                  min={1}
                  step={1}
                  value={form.coin_reward}
                  onChange={(e) => onChange((prev) => ({ ...prev, coin_reward: e.target.value }))}
                  className="admin-input cluv-tabular-nums"
                  required
                />
              </div>

              <div>
                <label htmlFor="am-target" className="admin-field-label">
                  Target Count <span className="am-req-mark">*</span>
                </label>
                <input
                  id="am-target"
                  type="number"
                  min={1}
                  step={1}
                  value={form.target_count}
                  onChange={(e) => onChange((prev) => ({ ...prev, target_count: e.target.value }))}
                  className="admin-input cluv-tabular-nums"
                  required
                />
              </div>

              <div>
                <label htmlFor="am-cooldown" className="admin-field-label">
                  Cooldown (Jam)
                </label>
                <input
                  id="am-cooldown"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="Kosong = default"
                  value={form.cooldown_hours}
                  onChange={(e) => onChange((prev) => ({ ...prev, cooldown_hours: e.target.value }))}
                  className="admin-input cluv-tabular-nums"
                />
              </div>

              {form.type === 'streak' && (
                <div>
                  <label htmlFor="am-streak-days" className="admin-field-label">
                    Streak Days
                  </label>
                  <input
                    id="am-streak-days"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="misal: 7"
                    value={form.streak_days}
                    onChange={(e) => onChange((prev) => ({ ...prev, streak_days: e.target.value }))}
                    className="admin-input cluv-tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="am-checkbox-row">
              <label htmlFor="am-is-active" className="am-checkbox-label">
                <input
                  id="am-is-active"
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => onChange((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="am-checkbox-input"
                />
                <span>Status Misi Aktif (Dapat dikerjakan &amp; diklaim pengguna)</span>
              </label>
            </div>
          </div>

          <div className="cluv-modal-footer">
            <button type="button" onClick={onClose} disabled={isSaving} className="cluv-btn is-outline is-sm">
              Batal
            </button>
            <button type="submit" disabled={isSaving} className="cluv-btn is-primary is-sm">
              <Save size={14} />
              <span>{isSaving ? 'Menyimpan...' : 'Simpan Misi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
