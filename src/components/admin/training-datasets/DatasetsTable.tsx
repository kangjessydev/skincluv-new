import { Eye, FileCode, RefreshCw, Sparkles, Star, Trash2 } from 'lucide-react'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import {
  getFeatureLabel,
  getTierBadgeMeta,
  type TrainingDatasetItem,
} from './types'

interface DatasetsTableProps {
  datasets: TrainingDatasetItem[]
  isLoading: boolean
  updatingId: string | null
  onSelect: (item: TrainingDatasetItem) => void
  onToggleExemplar: (item: TrainingDatasetItem) => void
  onRequestDelete: (item: TrainingDatasetItem) => void
}

export function DatasetsTable({
  datasets,
  isLoading,
  updatingId,
  onSelect,
  onToggleExemplar,
  onRequestDelete,
}: DatasetsTableProps) {
  return (
    <div className="cluv-card admin-table-card-body">
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Fitur AI</th>
              <th>Input Prompt Pengguna</th>
              <th className="admin-th-center">Tier &amp; Skor</th>
              <th className="admin-th-center">Few-Shot Exemplar</th>
              <th>Domain Tags</th>
              <th>Dibuat (WIB)</th>
              <th className="admin-th-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="admin-loading-cell">
                  <RefreshCw size={22} className="cluv-animate-spin ad-spin-icon" />
                  <div>Memuat dataset training AI...</div>
                </td>
              </tr>
            ) : datasets.length === 0 ? (
              <tr>
                <td colSpan={7} className="admin-empty-cell">
                  <FileCode size={30} className="ad-empty-icon" />
                  <div className="ad-empty-title">Belum ada sampel data training</div>
                  <div className="ad-empty-desc">
                    Sampel instruksi dan output akan masuk setelah proses kurasi feedback AI berjalan.
                  </div>
                </td>
              </tr>
            ) : (
              datasets.map((item) => {
                const tierMeta = getTierBadgeMeta(item.quality_tier)
                const isBusy = updatingId === item.id

                return (
                  <tr key={item.id} className="admin-table-row">
                    <td>
                      <span className="cluv-badge is-neutral is-sm">
                        {getFeatureLabel(item.feature_slug)}
                      </span>
                    </td>

                    <td>
                      <div className="ad-input-preview">
                        {item.user_input || '(Lampiran gambar multimodal)'}
                      </div>
                    </td>

                    <td className="admin-td-center">
                      <span className={`cluv-badge ${tierMeta.badgeClass} is-sm`}>
                        {item.quality_tier === 'gold' && <Star size={11} />}
                        {tierMeta.label}
                      </span>
                      <div className="ad-score-sub cluv-tabular-nums">
                        Skor: {item.quality_score.toFixed(2)}
                      </div>
                    </td>

                    <td className="admin-td-center">
                      <button
                        type="button"
                        onClick={() => onToggleExemplar(item)}
                        disabled={isBusy || Boolean(updatingId)}
                        aria-pressed={item.is_few_shot_exemplar}
                        className={`ad-exemplar-btn ${
                          item.is_few_shot_exemplar ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        <Sparkles size={11} />
                        <span>
                          {isBusy
                            ? 'Menyimpan...'
                            : item.is_few_shot_exemplar
                            ? 'Exemplar Aktif'
                            : 'Nonaktif'}
                        </span>
                      </button>
                    </td>

                    <td>
                      <div className="ad-tag-list">
                        {item.domain_tags.length === 0 ? (
                          <span className="admin-td-muted">—</span>
                        ) : (
                          item.domain_tags.slice(0, 3).map((tag) => (
                            <span key={`${item.id}-tag-${tag}`} className="ad-tag-pill">
                              #{tag}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    <td className="admin-td-muted cluv-tabular-nums ad-date-cell">
                      {formatWibShortDate(item.created_at)}
                    </td>

                    <td className="admin-td-right">
                      <div className="admin-inline-actions">
                        <button
                          type="button"
                          onClick={() => onSelect(item)}
                          className="cluv-btn is-outline is-sm admin-btn-compact"
                        >
                          <Eye size={13} />
                          <span>Detail</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(item)}
                          aria-label={`Hapus sampel dataset ${item.id}`}
                          className="cluv-btn is-outline is-sm admin-btn-compact ad-btn-danger-outline"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
