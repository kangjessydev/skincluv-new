import {
  AlertTriangle,
  Clock,
  Edit2,
  Eye,
  EyeOff,
  Info,
  Layers,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { formatWibBriefDate } from '@/utils/ledgerFormatters'
import { getHandbookCategoryConfig } from './handbookHelpers'
import type { HandbookEntry } from './types'

interface HandbookEntryListProps {
  entries: HandbookEntry[]
  isLoading: boolean
  togglingId: string | null
  onTogglePublish: (entry: HandbookEntry) => void
  onEdit: (entry: HandbookEntry) => void
  onRequestDelete: (entry: HandbookEntry) => void
}

export function HandbookEntryList({
  entries,
  isLoading,
  togglingId,
  onTogglePublish,
  onEdit,
  onRequestDelete,
}: HandbookEntryListProps) {
  if (isLoading) {
    return (
      <div className="ahb-state-box">
        <RefreshCw size={24} className="cluv-animate-spin ahb-state-spinner" />
        <div>Memuat buku panduan Skincluv...</div>
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="cluv-card ahb-empty-card">
        <Info size={32} className="ahb-empty-icon" />
        <h3 className="ahb-empty-title">Tidak ada entri panduan yang sesuai</h3>
        <p className="ahb-empty-desc">
          Coba ubah kata kunci pencarian atau atur ulang filter kategori di atas.
        </p>
      </div>
    )
  }

  return (
    <div className="ahb-entry-list">
      {entries.map((entry) => {
        const catCfg = getHandbookCategoryConfig(entry.category)
        const isToggling = togglingId === entry.id

        return (
          <div
            key={entry.id}
            className={`cluv-card admin-handbook-entry-card ahb-entry-card ${
              !entry.is_published ? 'is-draft' : ''
            }`}
          >
            <div className="ahb-entry-top">
              <div className="ahb-entry-badges">
                <span className="ahb-entry-title">{entry.canonical_name}</span>
                <code className="ahb-slug-code">slug: {entry.slug}</code>
                <span className={`cluv-badge ${catCfg.badgeModifier} is-sm`}>
                  {catCfg.label}
                </span>
                {entry.is_published ? (
                  <span className="cluv-badge is-teal is-sm">
                    <span className="ahb-status-dot is-active" />
                    Aktif di AI
                  </span>
                ) : (
                  <span className="cluv-badge is-neutral is-sm">
                    <span className="ahb-status-dot is-draft" />
                    Draft (Nonaktif)
                  </span>
                )}
              </div>

              <div className="ahb-entry-actions">
                <button
                  type="button"
                  onClick={() => onTogglePublish(entry)}
                  disabled={isToggling}
                  title={
                    entry.is_published
                      ? 'Nonaktifkan entri ini dari injeksi AI'
                      : 'Aktifkan entri ini ke injeksi AI'
                  }
                  className="cluv-btn is-outline is-sm ahb-btn-compact"
                >
                  {entry.is_published ? (
                    <>
                      <EyeOff size={13} />
                      <span>Nonaktifkan</span>
                    </>
                  ) : (
                    <>
                      <Eye size={13} />
                      <span>Aktifkan</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(entry)}
                  title="Edit rincian entri"
                  className="cluv-btn is-outline is-sm ahb-btn-compact"
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDelete(entry)}
                  title="Hapus entri ini"
                  aria-label={`Hapus entri ${entry.canonical_name}`}
                  className="cluv-btn is-outline is-sm ahb-btn-compact ahb-btn-danger-outline"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <div className="ahb-entry-desc">{entry.description}</div>

            <div className="admin-handbook-anti-box">
              <AlertTriangle size={15} className="admin-handbook-anti-icon" />
              <div>
                <strong className="ahb-anti-label">APA ITU BUKAN (ANTI-HALUSINASI): </strong>
                <span>{entry.what_it_is_not}</span>
              </div>
            </div>

            <div className="ahb-entry-meta">
              {entry.workflow && (
                <div className="ahb-meta-item">
                  <Layers size={13} />
                  <span>Alur: {entry.workflow}</span>
                </div>
              )}
              {entry.aliases.length > 0 && (
                <div className="ahb-meta-item">
                  <Sparkles size={13} />
                  <span>Sinonim: {entry.aliases.join(', ')}</span>
                </div>
              )}
              <div className="ahb-meta-item cluv-tabular-nums">
                <Clock size={13} />
                <span>Direview: {formatWibBriefDate(entry.last_reviewed)}</span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
