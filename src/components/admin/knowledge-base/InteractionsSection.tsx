import { Edit2, GitCompare, RefreshCw, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import { formatWibShortDate } from '@/utils/ledgerFormatters'
import { getInteractionSeverityMeta, type IngredientInteraction } from './types'

interface InteractionsSectionProps {
  interactions: IngredientInteraction[]
  isLoading: boolean
  searchQuery: string
  onSearchChange: (value: string) => void
  severityFilter: string
  onSeverityChange: (value: string) => void
  onEdit: (item: IngredientInteraction) => void
  onRequestDelete: (item: IngredientInteraction) => void
}

function InteractionSeverityBadge({ severity }: { severity: string }) {
  const meta = getInteractionSeverityMeta(severity)
  return <span className={`cluv-badge ${meta.badgeClass}`}>{meta.label}</span>
}

export function InteractionsSection({
  interactions,
  isLoading,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  onEdit,
  onRequestDelete,
}: InteractionsSectionProps) {
  return (
    <>
      <div className="cluv-card akb-filter-card">
        <div className="akb-search-wrap">
          <Search size={16} className="akb-search-icon" />
          <input
            type="text"
            placeholder="Cari pasangan bahan aktif, judul risiko, atau deskripsi..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="akb-search-input"
            aria-label="Cari matriks interaksi bahan"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="cluv-link is-muted"
              aria-label="Bersihkan pencarian interaksi"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="akb-filter-group">
          <select
            value={severityFilter}
            onChange={(e) => onSeverityChange(e.target.value)}
            className="akb-filter-select"
            aria-label="Filter tingkat keparahan interaksi"
          >
            <option value="all">Semua Tingkat Interaksi</option>
            <option value="fatal">Kontraindikasi Berat (fatal)</option>
            <option value="caution">Perlu Jeda (caution)</option>
            <option value="synergistic">Sinergis (synergistic)</option>
          </select>
        </div>
      </div>

      <div className="cluv-card akb-table-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="akb-th-left">Pasangan Bahan</th>
                <th className="akb-th-center">Tingkat</th>
                <th className="akb-th-left">Judul Risiko &amp; Panduan Layering</th>
                <th className="akb-th-center">Verifikasi</th>
                <th className="akb-th-left">Diperbarui (WIB)</th>
                <th className="akb-th-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="akb-empty-cell">
                    <RefreshCw size={24} className="cluv-animate-spin akb-empty-icon" />
                    <div>Memuat matriks interaksi bahan...</div>
                  </td>
                </tr>
              ) : interactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="akb-empty-cell">
                    <GitCompare size={32} className="akb-empty-icon is-muted" />
                    <div className="akb-empty-title">Belum ada aturan interaksi yang cocok</div>
                    <div className="akb-empty-sub">
                      Tambahkan pasangan bahan baru untuk memperkuat guardrail deterministik.
                    </div>
                  </td>
                </tr>
              ) : (
                interactions.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="akb-ingredient-name">
                        {item.ingredient_a} × {item.ingredient_b}
                      </div>
                      {item.bpom_warning && (
                        <div className="akb-flag-row">
                          <span className="akb-reg-pill is-warn">Ada Catatan BPOM</span>
                        </div>
                      )}
                    </td>

                    <td className="akb-td-center">
                      <InteractionSeverityBadge severity={item.severity} />
                    </td>

                    <td>
                      <div className="akb-ingredient-name">{item.risk_title}</div>
                      <div className="akb-desc-text" title={item.risk_description}>
                        {item.risk_description}
                      </div>
                      <div className="akb-aliases-text" title={item.clinical_action}>
                        Tindakan: {item.clinical_action}
                      </div>
                    </td>

                    <td className="akb-td-center">
                      {item.is_verified ? (
                        <span className="akb-verified-badge">
                          <ShieldCheck size={14} /> Terverifikasi
                        </span>
                      ) : (
                        <span className="akb-auto-badge">Draft</span>
                      )}
                    </td>

                    <td className="cluv-tabular-nums">
                      <span className="akb-aliases-text">
                        {formatWibShortDate(item.updated_at)}
                      </span>
                    </td>

                    <td className="akb-td-right">
                      <div className="akb-row-actions">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="cluv-btn is-outline is-sm"
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDelete(item)}
                          className="cluv-btn is-outline is-sm akb-btn-danger-outline"
                          aria-label={`Hapus interaksi ${item.ingredient_a} dan ${item.ingredient_b}`}
                          title="Hapus interaksi"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
