import { AlertCircle, Check, Copy, Save, Sparkles, Trash2, X } from 'lucide-react'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'
import { formatIdealResponse } from './trainingDatasetHelpers'
import { getFeatureLabel, type QualityTier, type TrainingDatasetItem } from './types'

interface DatasetDetailModalProps {
  dataset: TrainingDatasetItem | null
  scoreDraft: string
  tagsDraft: string
  detailError: string | null
  copiedResponse: boolean
  isMutating: boolean
  onScoreChange: (value: string) => void
  onTagsChange: (value: string) => void
  onUpdateTier: (id: string, tier: QualityTier) => void
  onToggleExemplar: (item: TrainingDatasetItem) => void
  onSaveMetadata: (e: React.FormEvent) => void
  onCopyResponse: () => void
  onRequestDelete: (item: TrainingDatasetItem) => void
  onClose: () => void
}

export function DatasetDetailModal({
  dataset,
  scoreDraft,
  tagsDraft,
  detailError,
  copiedResponse,
  isMutating,
  onScoreChange,
  onTagsChange,
  onUpdateTier,
  onToggleExemplar,
  onSaveMetadata,
  onCopyResponse,
  onRequestDelete,
  onClose,
}: DatasetDetailModalProps) {
  if (!dataset) return null

  return (
    <div className="cluv-modal-overlay" onClick={onClose}>
      <div
        className="cluv-modal-content ad-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-detail-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cluv-modal-header">
          <div>
            <h2 id="ad-detail-modal-title" className="cluv-modal-title">
              Detail Sampel Dataset Training AI
            </h2>
            <p className="cluv-modal-subtitle">
              Fitur: <code className="ad-slug-inline">{getFeatureLabel(dataset.feature_slug)}</code>
              {' · '}
              <span className="cluv-tabular-nums">{formatWibBriefDate(dataset.created_at)}</span>
              {dataset.source_log_id && (
                <>
                  {' · Log: '}
                  <code className="admin-mono-xs">{dataset.source_log_id.slice(0, 8)}…</code>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isMutating}
            className="cluv-modal-close-btn"
            aria-label="Tutup modal detail dataset"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cluv-modal-body">
          {detailError && (
            <div className="cluv-alert is-danger" role="alert">
              <div className="cluv-alert-icon">
                <AlertCircle size={18} />
              </div>
              <div className="cluv-alert-content">
                <p className="cluv-alert-message">{detailError}</p>
              </div>
            </div>
          )}

          <div className="ad-tier-selector-box">
            <div>
              <div className="ad-box-title">Tingkat Kurasi &amp; Status Exemplar</div>
              <div className="ad-box-desc">
                Hanya sampel Gold dan Silver yang diperbolehkan ikut ekspor dataset fine-tuning.
              </div>
            </div>

            <div className="ad-tier-actions">
              {(['candidate', 'silver', 'gold'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  disabled={isMutating}
                  onClick={() => onUpdateTier(dataset.id, tier)}
                  className={`cluv-btn is-sm ad-tier-btn ${
                    dataset.quality_tier === tier ? 'is-primary' : 'is-outline'
                  }`}
                >
                  {tier}
                </button>
              ))}
              <button
                type="button"
                disabled={isMutating}
                onClick={() => onToggleExemplar(dataset)}
                className={`ad-exemplar-btn ${
                  dataset.is_few_shot_exemplar ? 'is-active' : 'is-inactive'
                }`}
              >
                <Sparkles size={11} />
                <span>{dataset.is_few_shot_exemplar ? 'Exemplar Aktif' : 'Nonaktif'}</span>
              </button>
            </div>
          </div>

          <form onSubmit={onSaveMetadata} className="ad-metadata-form">
            <div className="admin-grid-2col">
              <div>
                <label htmlFor="ad-quality-score" className="admin-field-label">
                  Quality Score (0.0 – 1.0)
                </label>
                <input
                  id="ad-quality-score"
                  type="number"
                  min={0}
                  max={1}
                  step={0.05}
                  value={scoreDraft}
                  onChange={(e) => onScoreChange(e.target.value)}
                  className="admin-input cluv-tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ad-domain-tags" className="admin-field-label">
                  Domain Tags (Pisahkan dengan koma)
                </label>
                <input
                  id="ad-domain-tags"
                  type="text"
                  placeholder="misal: acne, niacinamide, guardrail"
                  value={tagsDraft}
                  onChange={(e) => onTagsChange(e.target.value)}
                  className="admin-input"
                />
              </div>
            </div>
            <div className="ad-metadata-actions">
              <button type="submit" disabled={isMutating} className="cluv-btn is-outline is-sm">
                <Save size={13} />
                <span>Simpan Skor &amp; Tags</span>
              </button>
            </div>
          </form>

          <div>
            <div className="ad-field-title">System Prompt</div>
            <div className="ad-box-preview">{dataset.system_prompt}</div>
          </div>

          <div>
            <div className="ad-field-title">Input Prompt Pengguna</div>
            <div className="ad-box-preview">
              {dataset.user_input || '(Lampiran gambar multimodal)'}
            </div>
          </div>

          <div>
            <div className="ad-output-header">
              <span className="ad-field-title">Ideal Output Response (Ground Truth)</span>
              <button type="button" onClick={onCopyResponse} className="cluv-btn is-outline is-sm">
                {copiedResponse ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedResponse ? 'Tersalin' : 'Salin Output'}</span>
              </button>
            </div>
            <pre className="ad-code-preview">{formatIdealResponse(dataset.ideal_response)}</pre>
          </div>
        </div>

        <div className="cluv-modal-footer ad-modal-footer-split">
          <button
            type="button"
            disabled={isMutating}
            onClick={() => onRequestDelete(dataset)}
            className="cluv-btn is-outline is-sm ad-btn-danger-outline"
          >
            <Trash2 size={14} />
            <span>Hapus Sampel</span>
          </button>

          <button type="button" onClick={onClose} disabled={isMutating} className="cluv-btn is-outline is-sm">
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
