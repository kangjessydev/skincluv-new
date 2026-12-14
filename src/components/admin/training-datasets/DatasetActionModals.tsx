import { AlertTriangle, Download, ShieldAlert, Trash2, X } from 'lucide-react'
import {
  getFeatureLabel,
  type DatasetExportPreview,
  type TrainingDatasetItem,
} from './types'

interface DatasetExportModalProps {
  isOpen: boolean
  preview: DatasetExportPreview
  consentChecked: boolean
  isMutating: boolean
  onToggleConsent: (checked: boolean) => void
  onConfirm: () => void
  onClose: () => void
}

export function DatasetExportModal({
  isOpen,
  preview,
  consentChecked,
  isMutating,
  onToggleConsent,
  onConfirm,
  onClose,
}: DatasetExportModalProps) {
  if (!isOpen) return null

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-export-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <div className="cluv-card-icon-wrap is-teal">
              <ShieldAlert size={18} />
            </div>
            <div>
              <h2 id="ad-export-modal-title" className="cluv-modal-title">
                Konfirmasi Ekspor Dataset (UU PDP)
              </h2>
              <p className="cluv-modal-subtitle">
                Gerbang de-identifikasi dan audit ekspor dataset training.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal ekspor"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          <div className="ad-export-summary">
            <div className="ad-export-row">
              <span>Sampel Terkurasi (Gold &amp; Silver)</span>
              <strong className="cluv-tabular-nums">{preview.exportedCount} baris</strong>
            </div>
            <div className="ad-export-row">
              <span>Baris Candidate (Diblokir Otomatis)</span>
              <strong className="cluv-tabular-nums">{preview.skippedCandidateCount} baris</strong>
            </div>
            <div className="ad-export-row">
              <span>Pola PII Disamarkan (Email/HP/NIK/Signed URL)</span>
              <strong className="cluv-tabular-nums">{preview.redactionCount} temuan</strong>
            </div>
          </div>

          {preview.exportedCount === 0 ? (
            <div className="cluv-alert is-danger" role="alert">
              <div className="cluv-alert-icon">
                <AlertTriangle size={18} />
              </div>
              <div className="cluv-alert-content">
                <p className="cluv-alert-message">
                  Tidak ada sampel bertier Gold atau Silver pada filter aktif. Kurasi minimal satu sampel sebelum mengekspor JSONL.
                </p>
              </div>
            </div>
          ) : (
            <label htmlFor="ad-export-consent" className="ad-consent-box">
              <input
                id="ad-export-consent"
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => onToggleConsent(e.target.checked)}
                className="ad-consent-checkbox"
              />
              <span>
                Saya telah meninjau sampel terpilih dan memastikan data bebas PII sebelum diunduh sesuai UU PDP No. 27/2022. Aktivitas ekspor akan dicatat di audit log.
              </span>
            </label>
          )}
        </div>

        <div className="cluv-modal-footer">
          <button type="button" onClick={onClose} disabled={isMutating} className="cluv-btn is-outline is-sm">
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isMutating || !consentChecked || preview.exportedCount === 0}
            className="cluv-btn is-primary is-sm"
          >
            <Download size={14} />
            <span>{isMutating ? 'Menyiapkan...' : 'Unduh JSONL Terkurasi'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

interface DatasetDeleteModalProps {
  target: TrainingDatasetItem | null
  isMutating: boolean
  onConfirm: () => void
  onClose: () => void
}

export function DatasetDeleteModal({
  target,
  isMutating,
  onConfirm,
  onClose,
}: DatasetDeleteModalProps) {
  if (!target) return null

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content ad-modal-delete"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-delete-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div className="admin-modal-header-title">
            <div className="cluv-card-icon-wrap is-rose">
              <Trash2 size={18} />
            </div>
            <div>
              <h2 id="ad-delete-modal-title" className="cluv-modal-title">
                Hapus Sampel Dataset
              </h2>
              <p className="cluv-modal-subtitle">
                Fitur: {getFeatureLabel(target.feature_slug)} · Tier: {target.quality_tier.toUpperCase()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            className="cluv-modal-close-btn"
            aria-label="Tutup konfirmasi hapus dataset"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          <p className="ad-delete-text">
            Apakah Anda yakin ingin menghapus sampel dataset ini secara permanen? Tindakan ini tidak dapat dibatalkan dan akan tercatat ke audit log.
          </p>
        </div>

        <div className="cluv-modal-footer">
          <button type="button" onClick={onClose} disabled={isMutating} className="cluv-btn is-outline is-sm">
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isMutating}
            className="cluv-btn is-primary is-sm ad-btn-danger-solid"
          >
            <Trash2 size={14} />
            <span>{isMutating ? 'Menghapus...' : 'Hapus Permanen'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
